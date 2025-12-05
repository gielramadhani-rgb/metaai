
import React, { useState, useEffect } from 'react';
import { 
  Project, Article, ArticleStatus, Code, ScreeningCriteria, ExclusionReason, 
  CodingSchema, Quote, CodingDimensionType, ImportStats, SuggestedTheme, AiConfig, ColumnConfig, PrismaStats
} from '../types';
import { screenArticleWithAI, suggestThemesFromDataset, runAutoCodingForArticles, suggestScreeningCriteria } from '../services/gemini';
import { inspectCsv, parseCsvHeuristic } from '../services/csvParser';
import { PrismaDiagram } from './PrismaDiagram';
import { 
  Upload, CheckCircle, XCircle, HelpCircle, 
  Cpu, BarChart2, Tag, BookOpen, Filter, Download, Lock,
  Settings, PlayCircle, CheckSquare, Plus, X, ListFilter,
  Globe, ChevronDown, ArrowRight, LayoutTemplate, Shield,
  Search, Edit3, Trash2, CheckSquare2, Save, Sparkles, AlertCircle
} from 'lucide-react';

interface WorkspaceProps {
  project: Project;
  aiConfig: AiConfig;
  onUpdateProject: (p: Project) => void;
  isDemo?: boolean;
  onSignupClick?: () => void;
}

const DEFAULT_CODING_SCHEMA: CodingSchema = {
  dimensions: [
    { id: 'context', label: 'Context', description: 'Subject, Grade Level, Location', color: 'bg-green-100 text-green-800 border-green-200', enabled: true },
    { id: 'method', label: 'Method', description: 'Research Design, Instruments, Analysis', color: 'bg-blue-100 text-blue-800 border-blue-200', enabled: true },
    { id: 'outcome', label: 'Outcome', description: 'Results, Findings, Effects', color: 'bg-amber-100 text-amber-800 border-amber-200', enabled: true },
    { id: 'implication', label: 'Implication', description: 'Recommendations, Future Work', color: 'bg-purple-100 text-purple-800 border-purple-200', enabled: false },
    { id: 'other', label: 'Other', description: 'Miscellaneous', color: 'bg-slate-100 text-slate-800 border-slate-200', enabled: false },
  ],
  extractionMode: 'balanced'
};

const DEFAULT_CRITERIA: ScreeningCriteria = {
  keywords: '',
  startYear: 2000,
  endYear: new Date().getFullYear(),
  population: '',
  intervention: '',
  studyDesign: '',
  language: 'English',
  inclusionPoints: [],
  exclusionPoints: []
};

const SchemaSettingsModal = ({ schema, onClose, onSave }: { schema: CodingSchema, onClose: () => void, onSave: (s: CodingSchema) => void }) => {
    const [localSchema, setLocalSchema] = useState<CodingSchema>(JSON.parse(JSON.stringify(schema)));

    const toggleDimension = (id: string) => {
        setLocalSchema(prev => ({
            ...prev,
            dimensions: prev.dimensions.map(d => d.id === id ? { ...d, enabled: !d.enabled } : d)
        }));
    };

    const updateDescription = (id: string, desc: string) => {
        setLocalSchema(prev => ({
            ...prev,
            dimensions: prev.dimensions.map(d => d.id === id ? { ...d, description: desc } : d)
        }));
    };

    const setMode = (mode: CodingSchema['extractionMode']) => {
        setLocalSchema(prev => ({ ...prev, extractionMode: mode }));
    };

    return (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Coding Schema Configuration</h3>
                        <p className="text-sm text-slate-500">Define how AI extracts qualitative data.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20}/></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    {/* Mode Section */}
                    <section>
                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">Extraction Mode</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {['conservative', 'balanced', 'exploratory'].map((mode) => (
                                <div 
                                    key={mode}
                                    onClick={() => setMode(mode as any)}
                                    className={`cursor-pointer border-2 rounded-lg p-4 transition text-center ${localSchema.extractionMode === mode ? 'border-teal-500 bg-teal-50' : 'border-slate-200 hover:border-slate-300'}`}
                                >
                                    <div className="font-bold text-slate-800 capitalize mb-1">{mode}</div>
                                    <div className="text-xs text-slate-500">
                                        {mode === 'conservative' ? 'High precision, fewer quotes.' : 
                                         mode === 'balanced' ? 'Standard sensitivity.' : 
                                         'Broader context, more quotes.'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Dimensions Section */}
                    <section>
                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">Coding Dimensions</h4>
                        <div className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden">
                            {localSchema.dimensions.map((dim) => (
                                <div key={dim.id} className="flex items-start gap-4 p-4 border-b border-slate-200 last:border-0 bg-white">
                                    <div className="pt-1">
                                        <input 
                                            type="checkbox" 
                                            checked={dim.enabled}
                                            onChange={() => toggleDimension(dim.id)}
                                            className="w-5 h-5 text-teal-600 rounded focus:ring-teal-500 border-gray-300 cursor-pointer"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${dim.color}`}>{dim.label}</span>
                                            {!dim.enabled && <span className="text-xs text-slate-400 font-medium">(Disabled)</span>}
                                        </div>
                                        <input 
                                            type="text" 
                                            value={dim.description}
                                            onChange={(e) => updateDescription(dim.id, e.target.value)}
                                            disabled={!dim.enabled}
                                            className={`w-full text-sm border-slate-200 rounded px-2 py-1 focus:ring-1 focus:ring-teal-500 outline-none ${!dim.enabled ? 'bg-slate-50 text-slate-400' : 'text-slate-600'}`}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <div className="p-6 border-t border-slate-200 flex justify-end gap-3 bg-slate-50 rounded-b-xl">
                    <button onClick={onClose} className="px-5 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition">Cancel</button>
                    <button onClick={() => { onSave(localSchema); onClose(); }} className="px-5 py-2 bg-teal-600 text-white font-bold rounded-lg hover:bg-teal-700 shadow-sm flex items-center gap-2">
                        <Save size={18} /> Save Schema
                    </button>
                </div>
            </div>
        </div>
    );
};

export const ProjectWorkspace: React.FC<WorkspaceProps> = ({ project, aiConfig, onUpdateProject, isDemo = false, onSignupClick }) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'screen' | 'code' | 'analyze'>('upload');
  const [articles, setArticles] = useState<Article[]>(project.articles);
  const [codes, setCodes] = useState<Code[]>(project.codes);
  const [codingSchema, setCodingSchema] = useState<CodingSchema>(project.codingSchema || DEFAULT_CODING_SCHEMA);
  const [showSchemaSettings, setShowSchemaSettings] = useState(false);
  
  // Criteria State
  const [criteria, setCriteria] = useState<ScreeningCriteria>(project.criteria || DEFAULT_CRITERIA);
  const [userContext, setUserContext] = useState("");
  const [suggestedInclusion, setSuggestedInclusion] = useState<string[]>([]);
  const [suggestedExclusion, setSuggestedExclusion] = useState<string[]>([]);
  const [showCriteriaConfig, setShowCriteriaConfig] = useState(true);

  // Pipeline State
  const [themeJob, setThemeJob] = useState<{status: 'idle' | 'running' | 'done' | 'error', progress: number, message: string}>({
      status: 'idle',
      progress: 0,
      message: ''
  });

  const [codingJob, setCodingJob] = useState<{status: 'idle' | 'running' | 'done' | 'error', progress: number, message: string}>({
      status: 'idle',
      progress: 0,
      message: ''
  });

  const [screeningJob, setScreeningJob] = useState<{status: 'idle' | 'running' | 'done' | 'error', progress: number, message: string}>({
      status: 'idle',
      progress: 0,
      message: ''
  });
  
  // Filter State for Screening
  const [filterMethod, setFilterMethod] = useState<string>('');
  const [filterKeyword, setFilterKeyword] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    setArticles(project.articles);
    setCodes(project.codes);
    if(project.codingSchema) setCodingSchema(project.codingSchema);
    if(project.criteria) setCriteria(project.criteria);
    
    // Auto-switch to screen if articles exist and screening not started/finished
    if (project.articles.length > 0 && activeTab === 'upload') {
        setActiveTab('screen');
    }
  }, [project]);

  // Auto-run coding AI when entering tab if needed
  useEffect(() => {
    if (activeTab === 'code' && project.themesGenerated && !codingJob.status.match(/running|done/) && !isDemo) {
        // Check if included articles lack coding
        const included = articles.filter(a => a.status === ArticleStatus.INCLUDED);
        const needsCoding = included.some(a => !a.autoCoding);
        
        if (needsCoding) {
            handleRunAutoCoding(included);
        }
    }
  }, [activeTab]);

  const updateProjectData = (partialProject: Partial<Project>) => {
    onUpdateProject({ ...project, ...partialProject });
  };

  const handleSaveSchema = (newSchema: CodingSchema) => {
      setCodingSchema(newSchema);
      updateProjectData({ codingSchema: newSchema });
  };

  // --------------------------------------------------------------------------------
  // 1. DATA IMPORT
  // --------------------------------------------------------------------------------

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isDemo) { alert("Upload disabled in demo."); return; }
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        try {
            const { articles: parsedArticles, stats } = await parseCsvHeuristic(file);
            const csvHeaderInfo = await inspectCsv(file);

            updateProjectData({ 
                csvHeaderInfo,
                articles: parsedArticles,
                themes: [], 
                screeningCompleted: false,
                themesGenerated: false
            });
            setActiveTab('screen');

        } catch (error) {
            console.error(error);
            alert("Failed to process CSV.");
            e.target.value = '';
        }
    }
  };

  // --------------------------------------------------------------------------------
  // 2. SCREENING (Screening 1 -> Theme Discovery)
  // --------------------------------------------------------------------------------

  // --- CRITERIA SUGGESTION HANDLER ---
  const handleSuggestCriteria = async () => {
    if(!aiConfig.apiKey) { alert("API Key Missing"); return; }
    
    setScreeningJob({ status: 'running', progress: 10, message: "Analyzing context..." });
    try {
        const suggestions = await suggestScreeningCriteria(aiConfig.apiKey, articles, userContext);
        setSuggestedInclusion(suggestions.inclusion);
        setSuggestedExclusion(suggestions.exclusion);
        setScreeningJob({ status: 'idle', progress: 0, message: "" });
    } catch (e:any) {
        console.error(e);
        setScreeningJob({ status: 'error', progress: 0, message: e.message });
    }
  };

  const addCriteriaPoint = (type: 'inclusion' | 'exclusion', text: string) => {
      const newCriteria = { ...criteria };
      if (type === 'inclusion') {
          if (!newCriteria.inclusionPoints.includes(text)) {
              newCriteria.inclusionPoints.push(text);
          }
      } else {
          if (!newCriteria.exclusionPoints.includes(text)) {
              newCriteria.exclusionPoints.push(text);
          }
      }
      setCriteria(newCriteria);
      updateProjectData({ criteria: newCriteria });
  };

  const removeCriteriaPoint = (type: 'inclusion' | 'exclusion', index: number) => {
      const newCriteria = { ...criteria };
      if (type === 'inclusion') {
          newCriteria.inclusionPoints.splice(index, 1);
      } else {
          newCriteria.exclusionPoints.splice(index, 1);
      }
      setCriteria(newCriteria);
      updateProjectData({ criteria: newCriteria });
  };
  
  // --- RUN BATCH SCREENING ---
  const handleRunAiScreening = async () => {
    if(!aiConfig.apiKey) { alert("API Key Missing"); return; }
    
    // Filter only unscreened or maybe articles
    const targets = articles.filter(a => a.status === ArticleStatus.UNSCREENED || a.status === ArticleStatus.MAYBE);
    
    if(targets.length === 0) { alert("No unscreened articles found."); return; }

    setScreeningJob({ status: 'running', progress: 0, message: `Screening ${targets.length} articles...` });

    // In a real app, use a queue. Here we process simple batch or one-by-one
    let processed = 0;
    const updatedArticles = [...articles];

    // For demo stability, limit to 5 at a time in loop or just process first 10
    const limit = 20;
    const batch = targets.slice(0, limit); 

    for (const article of batch) {
        try {
            const result = await screenArticleWithAI(aiConfig.apiKey, article, criteria);
            
            // Update article in local array
            const idx = updatedArticles.findIndex(a => a.id === article.id);
            if(idx !== -1) {
                updatedArticles[idx] = {
                    ...updatedArticles[idx],
                    aiSuggestion: result.decision,
                    aiReasoning: result.reasoning,
                    aiConfidence: result.confidence,
                    status: result.decision === 'included' ? ArticleStatus.INCLUDED : 
                            result.decision === 'excluded' ? ArticleStatus.EXCLUDED : ArticleStatus.MAYBE
                };
            }
        } catch (e) {
            console.error(e);
        }
        processed++;
        setScreeningJob(prev => ({ ...prev, progress: Math.round((processed / batch.length) * 100) }));
    }

    setArticles(updatedArticles);
    updateProjectData({ articles: updatedArticles });
    setScreeningJob({ status: 'done', progress: 100, message: `Screening complete for ${processed} articles.` });
    
    // Auto-hide criteria config after run to show results
    setShowCriteriaConfig(false);
  };


  const getUniqueMethods = () => Array.from(new Set(articles.map(a => a.method).filter(Boolean)));

  const getFilteredArticles = () => {
      return articles.filter(a => {
          const matchMethod = filterMethod ? a.method?.includes(filterMethod) : true;
          const matchKeyword = filterKeyword ? a.keywords.some(k => k.toLowerCase().includes(filterKeyword.toLowerCase())) : true;
          const matchStatus = filterStatus !== 'all' ? a.status === filterStatus : true;
          return matchMethod && matchKeyword && matchStatus;
      });
  };

  const filteredArticles = getFilteredArticles();

  const handleDecision = (id: string, decision: ArticleStatus) => {
      const updatedArticles = articles.map(a => a.id === id ? { ...a, status: decision } : a);
      setArticles(updatedArticles);
      updateProjectData({ articles: updatedArticles });
  };

  const handleBulkAction = (action: 'include' | 'exclude') => {
      const decision = action === 'include' ? ArticleStatus.INCLUDED : ArticleStatus.EXCLUDED;
      const updatedArticles = articles.map(a => {
          const isVisible = filteredArticles.some(fa => fa.id === a.id);
          return isVisible ? { ...a, status: decision } : a;
      });
      setArticles(updatedArticles);
      updateProjectData({ articles: updatedArticles });
  };

  const handleFinishRecordScreening = () => {
      const pending = articles.filter(a => a.status === ArticleStatus.UNSCREENED || a.status === ArticleStatus.MAYBE);
      if (pending.length > 0) {
          alert(`You still have ${pending.length} pending/maybe articles. Please resolve them first.`);
          return;
      }
      const included = articles.filter(a => a.status === ArticleStatus.INCLUDED).length;
      if (included === 0) {
          alert("You must include at least one article to proceed.");
          return;
      }
      updateProjectData({ screeningCompleted: true });
  };

  const handleGenerateThemes = async () => {
    if (isDemo) { alert("Demo Mode."); return; }
    if (!aiConfig.apiKey) { alert("Set API Key first."); return; }
    
    const includedArticles = articles.filter(a => a.status === ArticleStatus.INCLUDED);
    
    if (includedArticles.length === 0) {
        alert("No included articles found.");
        return;
    }

    try {
        setThemeJob({ status: 'running', progress: 10, message: `Preparing ${includedArticles.length} abstracts...` });
        
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("AI Request Timed Out (60s). Try fewer articles.")), 60000)
        );

        const aiPromise = suggestThemesFromDataset(aiConfig.apiKey, includedArticles);
        
        setThemeJob(prev => ({ ...prev, progress: 40, message: 'Analyzing content with AI...' }));
        
        const themes = await Promise.race([aiPromise, timeoutPromise]) as SuggestedTheme[];
        
        if (!themes || themes.length === 0) {
            throw new Error("AI returned no themes.");
        }

        setThemeJob({ status: 'done', progress: 100, message: `Successfully generated ${themes.length} themes!` });
        
        updateProjectData({ themes, themesGenerated: true });
    } catch (e: any) {
        console.error(e);
        setThemeJob({ status: 'error', progress: 0, message: e.message || "Failed to generate themes." });
    }
  };

  const toggleThemeUse = (themeId: string) => {
      if (!project.themes) return;
      const newThemes = project.themes.map(t => t.id === themeId ? { ...t, use: !t.use } : t);
      updateProjectData({ themes: newThemes });
  };

  // --------------------------------------------------------------------------------
  // 3. QUALITATIVE CODING & SCREENING 2
  // --------------------------------------------------------------------------------
  
  const getIncludedArticles = () => articles.filter(a => a.status === ArticleStatus.INCLUDED);

  const handleRunAutoCoding = async (articlesToCode: Article[]) => {
      if (!aiConfig.apiKey) {
          setCodingJob({ status: 'error', progress: 0, message: 'API Key Missing' });
          return;
      }

      try {
          setCodingJob({ status: 'running', progress: 10, message: `Auto-coding ${articlesToCode.length} articles...` });
          
          // Get active themes to guide AI
          const activeThemes = project.themes ? project.themes.filter(t => t.use).map(t => t.label) : [];

          // Call batch service with current Schema
          const codedData = await runAutoCodingForArticles(aiConfig.apiKey, articlesToCode, activeThemes, codingSchema);
          
          setCodingJob({ status: 'running', progress: 80, message: 'Merging codes...' });

          // Merge results back into articles
          const updatedArticles = articles.map(a => {
              const codingResult = codedData.find(c => c.articleId === a.id);
              if (codingResult) {
                  return { ...a, autoCoding: codingResult.autoCoding };
              }
              return a;
          });

          setArticles(updatedArticles);
          updateProjectData({ articles: updatedArticles });
          setCodingJob({ status: 'done', progress: 100, message: 'Coding Complete' });

      } catch (e: any) {
          console.error(e);
          setCodingJob({ status: 'error', progress: 0, message: e.message });
      }
  };

  const toggleScreening2 = (articleId: string, checked: boolean) => {
      const updatedArticles = articles.map(a => a.id === articleId ? { ...a, screening2Included: checked } : a);
      setArticles(updatedArticles);
      updateProjectData({ articles: updatedArticles });
  };

  // --------------------------------------------------------------------------------
  // RENDERERS
  // --------------------------------------------------------------------------------

  const renderImport = () => {
      if (!isDemo && !aiConfig.validated) {
        return (
            <div className="flex flex-col items-center justify-center h-96 border border-slate-200 rounded-xl bg-slate-50 p-8 text-center max-w-xl mx-auto mt-10">
                <Shield size={32} className="text-slate-400 mb-4" />
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Connect Gemini API</h3>
                <p className="text-slate-500 mb-4">Required for AI features.</p>
                <div className="text-sm bg-white p-4 rounded border mb-4 text-left space-y-2">
                    <p>API Key Status: <span className="font-bold text-red-500">Not Validated</span></p>
                </div>
            </div>
        );
      }
      return (
        <div className="flex flex-col items-center justify-center h-96 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 relative">
            <Upload size={48} className="text-slate-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-700">Upload CSV File</h3>
            <p className="text-slate-500 mb-6">Standard Scopus/WoS format supported</p>
            <label className={`bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg cursor-pointer transition ${isDemo ? 'pointer-events-none opacity-50' : ''}`}>
            Select CSV
            <input type="file" className="hidden" accept=".csv" onChange={handleFileUpload} disabled={isDemo} />
            </label>
        </div>
      );
  };

  const renderScreeningTab = () => {
    if (articles.length === 0) {
        return (
            <div className="text-center p-12 text-slate-500">
                <p>No data loaded. Please upload a CSV first.</p>
                <button onClick={() => setActiveTab('upload')} className="mt-4 text-teal-600 font-bold">Go to Import</button>
            </div>
        );
    }

    const includedCount = articles.filter(a => a.status === ArticleStatus.INCLUDED).length;
    const excludedCount = articles.filter(a => a.status === ArticleStatus.EXCLUDED).length;
    const maybeCount = articles.filter(a => a.status === ArticleStatus.MAYBE).length;
    const pendingCount = articles.filter(a => a.status === ArticleStatus.UNSCREENED).length;

    // Phase 2: Theme Discovery (Visible if screening done)
    if (project.screeningCompleted) {
        return (
            <div className="space-y-8 max-w-5xl mx-auto">
                <div className="bg-teal-50 border border-teal-200 p-6 rounded-xl flex justify-between items-center">
                    <div>
                        <h2 className="font-bold text-teal-800 text-lg">Screening Phase 1 Complete</h2>
                        <p className="text-teal-600 text-sm">You have included {includedCount} articles for qualitative analysis.</p>
                    </div>
                    <button onClick={() => updateProjectData({ screeningCompleted: false })} className="text-sm text-teal-700 hover:underline">
                        Back to Record Screening
                    </button>
                </div>

                <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h2 className="font-bold text-lg text-slate-800 mb-1">Generate Themes from Included Articles</h2>
                    <p className="text-sm text-slate-500 mb-4">AI will analyze abstracts of the {includedCount} included studies to suggest themes.</p>

                    <button 
                        onClick={handleGenerateThemes}
                        disabled={includedCount === 0 || themeJob.status === 'running'}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-bold transition mb-4 ${themeJob.status === 'running' ? 'bg-slate-300' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                    >
                        <Cpu size={18} />
                        {themeJob.status === 'running' ? 'Analyzing...' : 'Analyze with AI'}
                    </button>

                    {themeJob.status === 'running' && (
                        <div className="space-y-2 mb-4">
                            <div className="w-full bg-slate-100 rounded-full h-2">
                                <div className="bg-indigo-600 h-2 rounded-full transition-all duration-500" style={{width: `${themeJob.progress}%`}}></div>
                            </div>
                            <p className="text-xs text-slate-500">{themeJob.message}</p>
                        </div>
                    )}

                    {themeJob.status === 'error' && (
                        <div className="bg-red-50 text-red-600 p-3 rounded text-sm mb-4 border border-red-200">
                             <strong>Error:</strong> {themeJob.message}
                             <button onClick={() => setThemeJob({status:'idle', progress:0, message:''})} className="ml-4 underline text-xs">Reset</button>
                        </div>
                    )}
                     {themeJob.status === 'done' && (
                        <div className="bg-green-50 text-green-600 p-3 rounded text-sm mb-4 border border-green-200">
                             {themeJob.message}
                        </div>
                    )}

                    {project.themes && project.themes.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                            {project.themes.map(theme => (
                                <div key={theme.id} className={`p-4 rounded-lg border transition ${theme.use ? 'border-purple-500 bg-purple-50 shadow-sm' : 'border-slate-200 opacity-70'}`}>
                                    <div className="flex items-start gap-3">
                                        <input 
                                            type="checkbox" 
                                            checked={theme.use} 
                                            onChange={() => toggleThemeUse(theme.id)}
                                            className="mt-1.5 w-4 h-4 text-purple-600 rounded cursor-pointer"
                                        />
                                        <div>
                                            <h4 className="font-bold text-slate-800">{theme.label}</h4>
                                            <p className="text-sm text-slate-600 mt-1">{theme.description}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {project.themesGenerated && (
                        <div className="flex justify-end pt-6">
                             <button 
                                onClick={() => setActiveTab('code')}
                                className="flex items-center gap-2 px-8 py-3 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 shadow-lg transition"
                            >
                                Continue to Qualitative Coding <ArrowRight size={20}/>
                            </button>
                        </div>
                    )}
                </section>
            </div>
        );
    }

    // Phase 1: Record Screening
    const canFinish = pendingCount === 0 && maybeCount === 0 && includedCount > 0;

    return (
        <div className="space-y-6 max-w-6xl mx-auto h-[calc(100vh-140px)] flex flex-col">
            
            {/* Criteria Configuration Panel */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm shrink-0">
                <div className="flex justify-between items-center mb-4 cursor-pointer" onClick={() => setShowCriteriaConfig(!showCriteriaConfig)}>
                     <h3 className="font-bold text-slate-800 flex items-center gap-2">
                         <ListFilter size={20} className="text-teal-600"/> 
                         Defined Screening Criteria
                     </h3>
                     <ChevronDown size={20} className={`text-slate-400 transition ${showCriteriaConfig ? 'rotate-180' : ''}`} />
                </div>
                
                {showCriteriaConfig && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-200">
                        {/* Context Input */}
                        <div>
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Research Topic/Context</label>
                             <div className="flex gap-2 mt-1">
                                 <input 
                                    type="text" 
                                    value={userContext}
                                    onChange={(e) => setUserContext(e.target.value)}
                                    placeholder="e.g., 'Impact of AI on K-12 Education in developing countries'"
                                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                                 />
                                 <button 
                                    onClick={handleSuggestCriteria} 
                                    disabled={screeningJob.status === 'running'}
                                    className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-bold text-sm border border-indigo-200 hover:bg-indigo-100 flex items-center gap-2"
                                 >
                                     <Sparkles size={16} /> 
                                     {screeningJob.status === 'running' ? 'Thinking...' : 'Ask AI to Suggest'}
                                 </button>
                             </div>
                             {screeningJob.status === 'running' && <div className="text-xs text-indigo-500 mt-1">{screeningJob.message}</div>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Inclusion Column */}
                            <div className="bg-green-50/50 p-4 rounded-lg border border-green-100">
                                <h4 className="text-sm font-bold text-green-800 mb-2 flex items-center gap-2">
                                    <CheckCircle size={16}/> Inclusion Criteria
                                </h4>
                                <ul className="space-y-2 mb-3">
                                    {criteria.inclusionPoints.map((point, idx) => (
                                        <li key={idx} className="flex justify-between items-start bg-white p-2 rounded border border-green-100 text-sm">
                                            <span>{point}</span>
                                            <button onClick={() => removeCriteriaPoint('inclusion', idx)} className="text-slate-400 hover:text-red-500"><X size={14}/></button>
                                        </li>
                                    ))}
                                </ul>
                                {suggestedInclusion.length > 0 && (
                                    <div className="mt-3 border-t border-green-200 pt-2">
                                        <p className="text-xs font-bold text-green-600 mb-1">AI Suggestions:</p>
                                        <div className="space-y-1">
                                            {suggestedInclusion.map((sug, idx) => (
                                                !criteria.inclusionPoints.includes(sug) && (
                                                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                                                        <button onClick={() => addCriteriaPoint('inclusion', sug)} className="text-green-600 hover:bg-green-100 p-0.5 rounded"><Plus size={14}/></button>
                                                        {sug}
                                                    </div>
                                                )
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="mt-2 flex gap-2">
                                    <input type="text" id="new-inc" placeholder="Add inclusion criteria..." className="flex-1 text-sm border border-slate-300 rounded px-2 py-1" 
                                        onKeyDown={(e) => {
                                            if(e.key === 'Enter') {
                                                addCriteriaPoint('inclusion', e.currentTarget.value);
                                                e.currentTarget.value = '';
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Exclusion Column */}
                            <div className="bg-red-50/50 p-4 rounded-lg border border-red-100">
                                <h4 className="text-sm font-bold text-red-800 mb-2 flex items-center gap-2">
                                    <XCircle size={16}/> Exclusion Criteria
                                </h4>
                                <ul className="space-y-2 mb-3">
                                    {criteria.exclusionPoints.map((point, idx) => (
                                        <li key={idx} className="flex justify-between items-start bg-white p-2 rounded border border-red-100 text-sm">
                                            <span>{point}</span>
                                            <button onClick={() => removeCriteriaPoint('exclusion', idx)} className="text-slate-400 hover:text-red-500"><X size={14}/></button>
                                        </li>
                                    ))}
                                </ul>
                                {suggestedExclusion.length > 0 && (
                                    <div className="mt-3 border-t border-red-200 pt-2">
                                        <p className="text-xs font-bold text-red-600 mb-1">AI Suggestions:</p>
                                        <div className="space-y-1">
                                            {suggestedExclusion.map((sug, idx) => (
                                                !criteria.exclusionPoints.includes(sug) && (
                                                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                                                        <button onClick={() => addCriteriaPoint('exclusion', sug)} className="text-red-600 hover:bg-red-100 p-0.5 rounded"><Plus size={14}/></button>
                                                        {sug}
                                                    </div>
                                                )
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="mt-2 flex gap-2">
                                    <input type="text" id="new-exc" placeholder="Add exclusion criteria..." className="flex-1 text-sm border border-slate-300 rounded px-2 py-1" 
                                        onKeyDown={(e) => {
                                            if(e.key === 'Enter') {
                                                addCriteriaPoint('exclusion', e.currentTarget.value);
                                                e.currentTarget.value = '';
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end border-t pt-4">
                            <button 
                                onClick={handleRunAiScreening}
                                disabled={screeningJob.status === 'running'}
                                className="bg-teal-600 text-white px-6 py-2 rounded-lg font-bold shadow-sm hover:bg-teal-700 flex items-center gap-2"
                            >
                                <PlayCircle size={18} />
                                {screeningJob.status === 'running' ? `Screening... (${screeningJob.progress}%)` : 'Run AI Screening on Unscreened'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Stats Header */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center shrink-0">
                <div className="flex gap-6">
                    <div className="text-center">
                        <span className="text-xs text-slate-500 uppercase font-bold">Progress</span>
                        <div className="font-bold text-xl text-slate-700">{articles.length - pendingCount} / {articles.length}</div>
                    </div>
                    <div className="text-center">
                        <span className="text-xs text-slate-500 uppercase font-bold">Included</span>
                        <div className="font-bold text-xl text-green-600">{includedCount}</div>
                    </div>
                    <div className="text-center">
                        <span className="text-xs text-slate-500 uppercase font-bold">Excluded</span>
                        <div className="font-bold text-xl text-red-600">{excludedCount}</div>
                    </div>
                    <div className="text-center">
                        <span className="text-xs text-slate-500 uppercase font-bold">Maybe</span>
                        <div className="font-bold text-xl text-amber-500">{maybeCount}</div>
                    </div>
                </div>
                
                <button 
                    onClick={handleFinishRecordScreening}
                    disabled={!canFinish}
                    title={!canFinish ? "Resolve all pending/maybe items and include at least one." : ""}
                    className={`px-6 py-2 rounded-lg font-bold text-sm transition ${!canFinish ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm'}`}
                >
                    Finish Screening 1
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex gap-4 items-center flex-wrap shrink-0">
                <div className="flex items-center gap-2 border-r pr-4">
                    <Filter size={18} className="text-slate-400" />
                    <span className="text-sm font-semibold text-slate-700">Filters:</span>
                </div>
                
                <select 
                    className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-sm"
                    value={filterMethod}
                    onChange={(e) => setFilterMethod(e.target.value)}
                >
                    <option value="">All Methods</option>
                    {getUniqueMethods().map(m => <option key={m} value={m}>{m}</option>)}
                </select>

                <input 
                    type="text" 
                    placeholder="Filter by keyword..." 
                    className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-sm"
                    value={filterKeyword}
                    onChange={(e) => setFilterKeyword(e.target.value)}
                />

                <div className="flex-1"></div>

                <div className="flex gap-2">
                    <button onClick={() => handleBulkAction('include')} className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded border border-green-200 font-medium hover:bg-green-100">
                        Include Filtered
                    </button>
                    <button onClick={() => handleBulkAction('exclude')} className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded border border-red-200 font-medium hover:bg-red-100">
                        Exclude Filtered
                    </button>
                </div>
            </div>

            {/* Article List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {filteredArticles.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">No articles match your filters.</div>
                ) : (
                    filteredArticles.map(article => (
                        <div key={article.id} className={`bg-white p-5 rounded-xl border shadow-sm transition ${
                            article.status === ArticleStatus.INCLUDED ? 'border-green-300 bg-green-50/50' : 
                            article.status === ArticleStatus.EXCLUDED ? 'border-red-300 bg-red-50/50' : 
                            article.status === ArticleStatus.MAYBE ? 'border-amber-300 bg-amber-50/50' :
                            'border-slate-200'
                        }`}>
                            <div className="flex justify-between items-start mb-2">
                                <h4 className="font-bold text-slate-800 text-lg leading-tight flex-1">{article.title}</h4>
                                <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                    article.status === ArticleStatus.INCLUDED ? 'bg-green-100 text-green-700 border border-green-200' :
                                    article.status === ArticleStatus.EXCLUDED ? 'bg-red-100 text-red-700 border border-red-200' :
                                    article.status === ArticleStatus.MAYBE ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                                    'bg-slate-100 text-slate-500'
                                }`}>
                                    {article.status}
                                </span>
                            </div>
                            <p className="text-sm text-slate-600 mb-3 line-clamp-2">{article.abstract}</p>

                            {/* AI Reasoning Display - Enhanced Visibility */}
                            {article.aiReasoning && (
                                <div className={`mb-3 p-3 rounded-lg text-sm border flex items-start gap-3 ${
                                    article.status === ArticleStatus.INCLUDED ? 'bg-green-50 border-green-200 text-green-800' :
                                    article.status === ArticleStatus.EXCLUDED ? 'bg-red-50 border-red-200 text-red-800' :
                                    'bg-amber-50 border-amber-200 text-amber-800'
                                }`}>
                                    <Sparkles size={16} className="shrink-0 mt-0.5" />
                                    <div>
                                        <div className="font-bold mb-1">AI Decision: {article.status.toUpperCase()}</div>
                                        <div className="text-sm opacity-90 leading-relaxed">{article.aiReasoning}</div>
                                        <div className="mt-2 text-xs font-mono opacity-70">Confidence: {article.aiConfidence}%</div>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between">
                                <div className="flex gap-2">
                                    {article.method && <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-xs">{article.method}</span>}
                                    {article.keywords.slice(0, 3).map((k,i) => <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-500 border border-slate-200 rounded text-xs">{k}</span>)}
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleDecision(article.id, ArticleStatus.INCLUDED)} className="p-1.5 rounded bg-slate-100 hover:bg-green-100 text-slate-400 hover:text-green-600"><CheckCircle size={18} /></button>
                                    <button onClick={() => handleDecision(article.id, ArticleStatus.MAYBE)} className="p-1.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-400 hover:text-amber-600"><HelpCircle size={18} /></button>
                                    <button onClick={() => handleDecision(article.id, ArticleStatus.EXCLUDED)} className="p-1.5 rounded bg-slate-100 hover:bg-red-100 text-slate-400 hover:text-red-600"><XCircle size={18} /></button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
  };

  const renderCoding = () => {
    if (!project.themesGenerated) {
        return (
            <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl border border-slate-200 m-6">
                <div className="bg-slate-100 p-4 rounded-full mb-4"><Lock size={32} className="text-slate-400" /></div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Qualitative Coding is Locked</h3>
                <p className="text-slate-500 max-w-md text-center mb-6">Complete Screening 1 and Theme Discovery first.</p>
                <button onClick={() => setActiveTab('screen')} className="text-teal-600 font-bold hover:underline">Go to Screening</button>
            </div>
        );
    }

    const includedArticles = getIncludedArticles();
    
    return (
        <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6 shrink-0">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Qualitative Coding & Final Screening</h2>
                    <p className="text-slate-500 text-sm">Review AI-extracted codes and select articles for final synthesis.</p>
                </div>
                <div className="flex gap-4 items-center">
                    <button 
                        onClick={() => setShowSchemaSettings(true)}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-teal-600 font-medium text-sm flex items-center gap-2 transition"
                    >
                        <Settings size={16}/> Configure Schema
                    </button>
                    <div className="bg-slate-100 px-4 py-2 rounded-lg text-sm font-medium">
                        Total Included (S1): <strong>{includedArticles.length}</strong>
                    </div>
                    <div className="bg-green-100 text-green-800 px-4 py-2 rounded-lg text-sm font-medium border border-green-200">
                        Final Included (S2): <strong>{includedArticles.filter(a => a.screening2Included).length}</strong>
                    </div>
                </div>
            </div>

            {codingJob.status === 'running' && (
                <div className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-3 rounded-lg mb-4 flex items-center gap-3 animate-pulse">
                    <Cpu size={20} />
                    <span className="font-medium">{codingJob.message} ({codingJob.progress}%)</span>
                </div>
            )}
            
            {codingJob.status === 'error' && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                    <strong>Auto-Coding Error:</strong> {codingJob.message}
                </div>
            )}
            
            <div className="bg-white rounded-xl shadow border border-slate-200 flex-1 overflow-hidden flex flex-col">
                <div className="overflow-x-auto overflow-y-auto flex-1">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600 font-bold border-b sticky top-0">
                            <tr>
                                <th className="p-4 w-1/5">Article</th>
                                <th className="p-4 w-1/4">Primary Quote</th>
                                <th className="p-4 w-1/4">Codes</th>
                                <th className="p-4 w-1/6">Selective Theme</th>
                                <th className="p-4 w-1/12 text-center">Final Include (S2)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {includedArticles.map(article => (
                                <tr key={article.id} className="hover:bg-slate-50/50 transition border-b border-slate-100 last:border-0">
                                    {/* Article: Title (Bold) and Authors/Year (Small, Regular) */}
                                    <td className="p-4 align-top">
                                        <div className="font-bold text-slate-800 text-sm mb-1 leading-snug">
                                            {article.title}
                                        </div>
                                        <div className="text-xs text-slate-500 font-normal">
                                            {article.authors.join(', ')} • {article.year}
                                        </div>
                                    </td>

                                    {/* Primary Quote */}
                                    <td className="p-4 align-top">
                                        {article.autoCoding?.primaryQuote ? (
                                            <div className="text-slate-700 text-xs italic bg-slate-50 p-3 rounded border border-slate-200">
                                                "{article.autoCoding.primaryQuote}"
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic text-xs flex items-center gap-1">
                                                <Cpu size={14} className="animate-pulse"/> Extracting quote...
                                            </span>
                                        )}
                                    </td>

                                    {/* Codes: Open and Axial separated */}
                                    <td className="p-4 align-top">
                                        {article.autoCoding ? (
                                            <div className="space-y-3">
                                                {/* Open Codes */}
                                                <div>
                                                    <div className="text-[10px] uppercase text-slate-400 font-bold mb-1">Open Codes</div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {article.autoCoding.openCodes.map((code, idx) => (
                                                            <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[11px] font-medium">
                                                                {code}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                {/* Axial Codes */}
                                                <div>
                                                    <div className="text-[10px] uppercase text-slate-400 font-bold mb-1">Axial Codes</div>
                                                    <ul className="text-xs text-slate-600 space-y-1">
                                                        {article.autoCoding.axialCodes.map((axial, idx) => (
                                                            <li key={idx} className="flex items-start gap-1">
                                                                <span className="font-semibold text-slate-700 whitespace-nowrap">• {axial.name}:</span>
                                                                <span className="text-slate-500">{axial.openCodes.join(', ')}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-slate-300 text-xs">-</span>
                                        )}
                                    </td>

                                    {/* Selective Theme */}
                                    <td className="p-4 align-top">
                                        {article.autoCoding?.selectiveTheme ? (
                                            <div className="inline-block px-2.5 py-1 bg-purple-100 text-purple-800 border border-purple-200 rounded text-xs font-semibold">
                                                {article.autoCoding.selectiveTheme}
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 text-xs">No theme</span>
                                        )}
                                    </td>

                                    {/* Final Include (S2) Checkbox */}
                                    <td className="p-4 align-top text-center">
                                        <div className="flex justify-center pt-2">
                                            <input
                                                type="checkbox"
                                                className="w-5 h-5 text-teal-600 rounded focus:ring-teal-500 border-gray-300 cursor-pointer"
                                                checked={article.screening2Included || false}
                                                onChange={(e) => toggleScreening2(article.id, e.target.checked)}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {/* Render Schema Modal if open */}
            {showSchemaSettings && (
                <SchemaSettingsModal 
                    schema={codingSchema} 
                    onClose={() => setShowSchemaSettings(false)} 
                    onSave={handleSaveSchema} 
                />
            )}
        </div>
    );
  };

  const renderAnalyze = () => {
      const stats: PrismaStats = {
          identified: project.csvHeaderInfo?.totalRows || articles.length,
          duplicatesRemoved: 0, // Placeholder
          screened: articles.filter(a => a.status !== ArticleStatus.UNSCREENED).length,
          excludedScreening1: articles.filter(a => a.status === ArticleStatus.EXCLUDED).length,
          eligibleForCoding: articles.filter(a => a.status === ArticleStatus.INCLUDED).length,
          excludedScreening2: articles.filter(a => a.status === ArticleStatus.INCLUDED && !a.screening2Included).length,
          included: articles.filter(a => a.screening2Included).length
      };

      return (
        <div className="p-8 max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 mb-8">Analysis & Reporting</h2>
            <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 mb-8 flex justify-center">
                <PrismaDiagram stats={stats} />
            </div>
        </div>
      );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-white px-6">
        <button onClick={() => setActiveTab('upload')} className={`py-4 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${activeTab === 'upload' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}><Upload size={16} /> Data Import</button>
        <button onClick={() => setActiveTab('screen')} className={`py-4 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${activeTab === 'screen' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}><Filter size={16} /> Screening 1 & Themes</button>
        <button onClick={() => setActiveTab('code')} className={`py-4 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${activeTab === 'code' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}><Tag size={16} /> Qualitative Coding</button>
        <button onClick={() => setActiveTab('analyze')} className={`py-4 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${activeTab === 'analyze' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}><BarChart2 size={16} /> Analysis & PRISMA</button>
      </div>

      <div className="flex-1 bg-slate-50 p-6 overflow-y-auto">
        <div className="max-w-7xl mx-auto h-full">
          {activeTab === 'upload' && renderImport()}
          {activeTab === 'screen' && renderScreeningTab()}
          {activeTab === 'code' && renderCoding()}
          {activeTab === 'analyze' && renderAnalyze()}
        </div>
      </div>
    </div>
  );
};
