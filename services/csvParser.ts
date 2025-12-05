
import { Article, ArticleStatus, ImportStats, CsvHeaderInfo } from '../types';

// Helper to parse a single CSV line handling quotes
const parseCSVLine = (text: string): string[] => {
  const result: string[] = [];
  let cell = '';
  let inQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (char === '"') {
      if (inQuotes && text[i+1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  result.push(cell);
  return result.map(c => c.trim().replace(/^"|"$/g, '').trim());
};

const cleanText = (text: string) => {
  return text ? text.replace(/[\r\n]+/g, ' ').trim() : '';
};

// Reads header and samples without parsing full file
export const inspectCsv = (file: File): Promise<CsvHeaderInfo> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        // Read first 50KB to ensure we get enough rows for meaningful AI sampling
        const blob = file.slice(0, 51200); 
        
        reader.onload = (e) => {
            try {
                let content = e.target?.result as string;
                content = content.replace(/^\uFEFF/, '');
                const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
                
                if (lines.length < 2) throw new Error("File too short");

                const headers = parseCSVLine(lines[0]);
                // Grab up to 20 rows for better theme discovery context
                const sampleRows = lines.slice(1, 21).map(parseCSVLine);

                resolve({ 
                    headers, 
                    sampleRows,
                    totalRows: lines.length - 1 
                });
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsText(blob);
    });
};

// Auto-detects Title, Abstract, Year, etc. based on header names
export const parseCsvHeuristic = (file: File): Promise<{ articles: Article[], stats: ImportStats }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        let content = e.target?.result as string;
        content = content.replace(/^\uFEFF/, '');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        
        if (lines.length < 2) throw new Error("File too short");

        const headers = parseCSVLine(lines[0]);
        const headerLower = headers.map(h => h.toLowerCase());

        // Heuristic Mapping
        const findIndex = (patterns: string[]) => headerLower.findIndex(h => patterns.some(p => h.includes(p)));

        const idxTitle = findIndex(['title', 'ti', 'name', 'headline']);
        const idxYear = findIndex(['year', 'date', 'published', 'py']);
        const idxAuthors = findIndex(['author', 'au', 'creator']);
        const idxAbstract = findIndex(['abstract', 'ab', 'summary', 'description']);
        const idxKeywords = findIndex(['keyword', 'kw', 'subject']);
        const idxJournal = findIndex(['journal', 'source', 'publication']);
        const idxDoi = findIndex(['doi', 'digital object']);
        const idxAffiliation = findIndex(['affiliat', 'institution']);
        const idxCorrespondence = findIndex(['correspondence', 'address']);
        
        // New: Method column detection
        const idxMethod = findIndex(['method', 'study design', 'methodology']);

        const articles: Article[] = [];
        let valid = 0;
        let invalid = 0;

        // Process Rows
        for (let i = 1; i < lines.length; i++) {
            const row = parseCSVLine(lines[i]);
            
            // Fallback: If title not found, use first column if available
            const titleVal = idxTitle !== -1 ? row[idxTitle] : row[0];

            if (!titleVal || titleVal === '') {
                invalid++;
                continue;
            }

            const title = cleanText(titleVal);
            
            let year = 0;
            if (idxYear !== -1 && row[idxYear]) {
                const y = parseInt(row[idxYear]);
                if (!isNaN(y)) year = y;
            }

            const authors = (idxAuthors !== -1 && row[idxAuthors]) 
                ? row[idxAuthors].split(/[;,]/).map(a => a.trim()).filter(a => a) 
                : ["Unknown"];

            const abstract = (idxAbstract !== -1 && row[idxAbstract]) ? cleanText(row[idxAbstract]) : "No abstract";
            const journal = (idxJournal !== -1 && row[idxJournal]) ? cleanText(row[idxJournal]) : "Unknown Source";
            const keywords = (idxKeywords !== -1 && row[idxKeywords]) 
                ? row[idxKeywords].split(/[;,]/).map(k => k.trim()).filter(k => k) 
                : [];
            const doi = (idxDoi !== -1 && row[idxDoi]) ? cleanText(row[idxDoi]) : undefined;
            const method = (idxMethod !== -1 && row[idxMethod]) ? cleanText(row[idxMethod]) : undefined;

            // Country Extraction
            let country = undefined;
            const affRaw = idxAffiliation !== -1 ? row[idxAffiliation] : '';
            const corrRaw = idxCorrespondence !== -1 ? row[idxCorrespondence] : '';
            const rawLoc = affRaw || corrRaw;
            
            if (rawLoc) {
                const parts = rawLoc.split(/[;,]/);
                const lastPart = parts[parts.length - 1].trim();
                // Simple heuristic: if it looks like a country (alphabetic), use it
                if (lastPart && /^[a-zA-Z\s\.]+$/.test(lastPart)) {
                    country = lastPart;
                }
            }

            const article: Article = {
                id: `imp-${Date.now()}-${i}`,
                title,
                year,
                authors,
                journal,
                abstract,
                keywords,
                method, // Save method
                status: ArticleStatus.UNSCREENED,
                doi,
                country
            };

            articles.push(article);
            valid++;
        }

        resolve({
            articles,
            stats: {
                totalRows: lines.length - 1,
                valid,
                invalid,
                duplicates: 0
            }
        });

      } catch (err) {
        reject(err);
      }
    };
    reader.readAsText(file);
  });
};
