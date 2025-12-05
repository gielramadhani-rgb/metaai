
import { GoogleGenAI, Type } from "@google/genai";
import { Article, ScreeningCriteria, CodingSchema, Quote, CodingDimensionType, SuggestedTheme, AutoCoding } from "../types";

// Helper to get client securely
const getClient = (apiKey: string) => {
  return new GoogleGenAI({ apiKey });
};

// --- API Validation ---
export const validateGeminiApiKey = async (apiKey: string): Promise<{ success: boolean; message: string }> => {
  if (!apiKey) return { success: false, message: "API Key is empty" };

  try {
    const model = "gemini-2.5-flash"; 
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const payload = {
      contents: [{ parts: [{ text: "Say OK" }] }],
      generationConfig: { maxOutputTokens: 5 }
    };

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMsg = data?.error?.message || data?.error?.status || "Unknown Error";
      if (response.status === 403) return { success: false, message: `Access Denied (403). Check if your API key restricts this referrer/domain. Error: ${errorMsg}` };
      if (response.status === 429) return { success: false, message: `Quota Exceeded (429). You may have run out of free tier requests. Error: ${errorMsg}` };
      if (response.status === 400) return { success: false, message: `Invalid Request (400). Check if the API key is valid. Error: ${errorMsg}` };
      return { success: false, message: `Connection failed (${response.status}): ${errorMsg}` };
    }

    if (data?.candidates?.[0]?.content) {
      return { success: true, message: "Connection successful! AI features ready." };
    } else {
      return { success: false, message: "Connected, but received empty response from model." };
    }

  } catch (error: any) {
    console.error("API Validation Failed:", error);
    return { success: false, message: `Network Error: ${error.message || String(error)}` };
  }
};

// --- NEW SERVICE: Suggest Screening Criteria ---
export const suggestScreeningCriteria = async (
  apiKey: string,
  articles: Article[],
  userContext: string = ""
): Promise<{ inclusion: string[]; exclusion: string[] }> => {
  const ai = getClient(apiKey);
  
  // Sample abstract to give AI context
  const sample = articles.slice(0, 10).map(a => `- ${a.title} (${a.keywords.join(', ')})`).join('\n');

  const prompt = `
    You are a Systematic Review Expert. 
    Based on the following sample article titles/keywords and the user's research topic, suggest 5-7 clear Inclusion Criteria and 5-7 Exclusion Criteria.
    
    User Topic/Context: "${userContext || 'General Systematic Review'}"
    
    Sample Articles:
    ${sample}

    Return strictly a JSON object:
    {
      "inclusion": ["criteria 1", "criteria 2", ...],
      "exclusion": ["criteria 1", "criteria 2", ...]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            inclusion: { type: Type.ARRAY, items: { type: Type.STRING } },
            exclusion: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["inclusion", "exclusion"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text);
  } catch (error: any) {
    console.error("Criteria Suggestion Error:", error);
    throw new Error("Failed to suggest criteria.");
  }
};

// --- EXISTING SERVICES ---

export const screenArticleWithAI = async (
  apiKey: string,
  article: Article,
  criteria: ScreeningCriteria
): Promise<{ decision: 'included' | 'excluded' | 'maybe'; reasoning: string; confidence: number }> => {
  const ai = getClient(apiKey);
  
  // Construct dynamic prompt based on whether specific points exist
  let criteriaText = "";
  if (criteria.inclusionPoints.length > 0 || criteria.exclusionPoints.length > 0) {
      criteriaText = `
      **SCREENING RULES (STRICT)**:
      
      A) EXCLUSION CRITERIA (If ANY of these are met, the article MUST be EXCLUDED):
      ${criteria.exclusionPoints.map((p, i) => `${i+1}. ${p}`).join('\n')}

      B) INCLUSION CRITERIA (The article MUST meet MOST/ALL of these to be INCLUDED):
      ${criteria.inclusionPoints.map((p, i) => `${i+1}. ${p}`).join('\n')}

      LOGIC:
      1. First, check all EXCLUSION criteria. If any matches, decision is 'excluded'.
      2. If no exclusion matches, check INCLUSION criteria. If matches, decision is 'included'.
      3. If abstract is missing or insufficient to judge, decision is 'maybe'.
      `;
  } else {
      // Fallback to legacy fields if no points defined
      criteriaText = `
      Criteria:
      - Keywords: ${criteria.keywords}
      - Year Range: ${criteria.startYear} to ${criteria.endYear}
      - Population: ${criteria.population}
      - Intervention: ${criteria.intervention}
      - Study Design: ${criteria.studyDesign}
      - Language: ${criteria.language}
      `;
  }

  const prompt = `
    You are an expert screener for a Systematic Review.
    
    ${criteriaText}

    ARTICLE TO SCREEN:
    Title: "${article.title}"
    Keywords: "${article.keywords.join(', ')}"
    Abstract: "${article.abstract}"
    Year: ${article.year}
    Method: ${article.method || 'Not specified'}

    TASK:
    Determine if this article should be included or excluded based on the provided criteria.

    OUTPUT JSON:
    {
      "decision": "included" | "excluded" | "maybe",
      "reasoning": "A concise explanation citing the specific criteria number (e.g., 'Violates Exclusion #2', 'Meets Inclusion #1 and #3').",
      "confidence": number (0-100)
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            decision: { type: Type.STRING, enum: ['included', 'excluded', 'maybe'] },
            reasoning: { type: Type.STRING },
            confidence: { type: Type.NUMBER }
          },
          required: ["decision", "reasoning", "confidence"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text);
  } catch (error) {
    return { decision: 'maybe', reasoning: "AI Error", confidence: 0 };
  }
};

export const suggestCodesForText = async (
  apiKey: string,
  text: string,
  existingCodes: string[]
): Promise<{ suggestedCodes: string[]; themes: string[] }> => {
  const ai = getClient(apiKey);
  const prompt = `Analyze this text for qualitative codes. Existing: ${existingCodes.join(', ')}. Text: "${text}"`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedCodes: { type: Type.ARRAY, items: { type: Type.STRING } },
            themes: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });
    if (!response.text) return { suggestedCodes: [], themes: [] };
    return JSON.parse(response.text);
  } catch (error) {
    return { suggestedCodes: ["Error"], themes: [] };
  }
};

export const extractQuotesFromText = async (
  apiKey: string,
  articleId: string,
  text: string,
  schema: CodingSchema
): Promise<Quote[]> => {
  const ai = getClient(apiKey);
  const enabledDimensions = schema.dimensions.filter(d => d.enabled);
  const dimensionPrompts = enabledDimensions.map(d => `- ${d.label} (${d.description})`).join('\n');

  const prompt = `
    Extract verbatim quotes matching dimensions:
    ${dimensionPrompts}
    Mode: ${schema.extractionMode}
    Text: "${text}"
    Return JSON array of {text, dimension}.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              dimension: { type: Type.STRING, enum: ['context', 'method', 'outcome', 'implication', 'other'] }
            },
            required: ["text", "dimension"]
          }
        }
      }
    });

    const resText = response.text;
    if (!resText) return [];
    const rawQuotes = JSON.parse(resText);
    
    return rawQuotes.map((q: any) => ({
      id: `q-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      articleId: articleId,
      text: q.text,
      dimension: q.dimension as CodingDimensionType,
      codes: []
    }));
  } catch (error) {
    return [];
  }
};

// --- NEW PIPELINE: Automated Qualitative Coding ---
export const runAutoCodingForArticles = async (
  apiKey: string,
  articles: Article[],
  existingThemes: string[] = [],
  schema?: CodingSchema
): Promise<{ articleId: string; autoCoding: AutoCoding }[]> => {
  const ai = getClient(apiKey);
  
  // We limit the batch size here to avoid token limits, but for demo let's assume < 10 articles passed
  // In production, you'd loop this.
  const batch = articles.slice(0, 15); 

  const themesContext = existingThemes.length > 0 
    ? `\n    **PREFERRED THEMES**: Try to align the 'selectiveTheme' with one of these if applicable: ${existingThemes.join(', ')}.`
    : '';

  const schemaInstruction = schema 
    ? `\n    **FOCUS DIMENSIONS**: When extracting the 'primaryQuote' and 'openCodes', prioritize content related to these dimensions if enabled: ${schema.dimensions.filter(d => d.enabled).map(d => `${d.label} (${d.description})`).join(', ')}.` 
    : '';

  const prompt = `
    You are an expert qualitative researcher analyzing academic papers. 
    I will provide a list of articles (Title, Abstract, Keywords).
    For EACH article, extract specific qualitative data.

    **OUTPUT FORMAT**: Return ONLY a valid JSON ARRAY of objects.
    
    **INSTRUCTIONS PER ARTICLE**:
    1. **primaryQuote**: Extract one specific, verbatim sentence from the abstract that captures the main finding or contribution. If no direct quote is suitable or abstract is missing, write a 1-sentence summary of the main contribution. Do NOT leave this empty.
    2. **openCodes**: Identify 3-5 short, descriptive tags (Open Codes) representing key concepts.
    3. **axialCodes**: Group the open codes into 1-2 broader Categories (Axial Codes). Structure: { "name": "Category", "openCodes": ["code1"] }.
    4. **selectiveTheme**: Assign ONE overarching theme name that best fits the article.${themesContext}${schemaInstruction}

    **JSON STRUCTURE**:
    [
      {
        "articleId": "...",
        "autoCoding": {
            "primaryQuote": "The exact sentence from the text...",
            "openCodes": ["code1", "code2"],
            "axialCodes": [
              { "name": "Category A", "openCodes": ["code1"] }
            ],
            "selectiveTheme": "Theme Name"
        }
      }
    ]

    **ARTICLES TO PROCESS**:
    ${batch.map(a => `ID: ${a.id}
    Title: ${a.title}
    Abstract: ${a.abstract || "No abstract provided."}
    Keywords: ${(a.keywords || []).join(', ')}
    ---`).join('\n')}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const cleanJson = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(cleanJson);

    if (!Array.isArray(result)) throw new Error("AI did not return an array");

    return result; 
  } catch (error: any) {
    console.error("Auto-coding error:", error);
    throw new Error(error.message || "Failed to auto-code articles");
  }
};

// --- NEW PIPELINE: Theme Suggestion from Included Articles ---
export const suggestThemesFromDataset = async (
    apiKey: string,
    articles: Article[]
): Promise<SuggestedTheme[]> => {
    const ai = getClient(apiKey);
    
    // Sample up to 100 articles to avoid token limits
    const sampledArticles = articles.slice(0, 100);
    
    // Construct prompt with samples
    const prompt = `
        You are a senior researcher performing a systematic review. 
        I have provided a list of articles that have been INCLUDED in the review after Title/Abstract screening.
        
        Based on these titles, abstracts, and keywords, identify 5 to 10 major themes or research topics present in this collection.
        
        Return a JSON ARRAY. Each item must have:
        - id: (string, kebab-case)
        - label: (short theme name)
        - description: (brief description of the theme, 1-2 sentences)
        - keywords: (list of 3-5 keywords associated with this theme)

        Do not output markdown code blocks. STRICTLY return a JSON array.

        Included Articles:
        ${sampledArticles.map((a, i) => `#${i+1}: ${a.title} — ${a.abstract.slice(0, 200)}... [Keywords: ${a.keywords.join(', ')}]`).join('\n\n')}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });

        const text = response.text;
        if (!text) throw new Error("No response from AI");

        // CLEANUP: Remove potential markdown backticks
        const cleanJson = text.replace(/```json|```/g, '').trim();
        
        let themes;
        try {
            themes = JSON.parse(cleanJson);
        } catch (e) {
            console.error("JSON Parse Error:", text);
            throw new Error("AI returned invalid JSON format.");
        }

        if (!Array.isArray(themes)) {
             throw new Error("AI response was not an array of themes.");
        }

        return themes.map((t: any, idx: number) => ({ 
            id: t.id || `theme-${idx}-${Date.now()}`,
            label: t.label || `Theme ${idx + 1}`,
            description: t.description || "",
            keywords: t.keywords || [],
            use: true 
        }));

    } catch (error: any) {
        console.error("AI Theme Suggestion Error:", error);
        throw new Error(error.message || "Failed to generate themes");
    }
};
