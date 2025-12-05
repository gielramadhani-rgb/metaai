
import React, { useState, useEffect } from 'react';
import { User, UserRole, Project, ProjectType, ArticleStatus, Code, AiConfig } from './types';
import { Layout } from './components/Layout';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { 
  ArrowRight, Check, Play, Search, Code as CodeIcon, BarChart, 
  Shield, Lock, Activity, Users, Globe, Database, FileText, 
  Layers, Download, HelpCircle, ChevronDown, ChevronUp, Star,
  Zap, Loader2
} from 'lucide-react';
import { validateGeminiApiKey } from './services/gemini';
import { db } from './services/database';

// --- Types for App Views ---
type ViewState = 'landing' | 'login' | 'signup' | 'forgot-password' | 'dashboard' | 'settings' | 'demo';

const EMPTY_PROJECT: Project = {
  id: 'p-new',
  name: 'New Systematic Review',
  type: ProjectType.SYSTEMATIC_REVIEW,
  description: '',
  createdAt: new Date().toISOString(),
  articles: [],
  codes: []
};

// --- Helper Components ---

const UploadStep = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-500">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const Header: React.FC<{ onLogin: () => void; onSignup: () => void; isPublic?: boolean }> = ({ onLogin, onSignup, isPublic = true }) => {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="flex justify-between items-center px-8 py-5 border-b border-slate-100 bg-white sticky top-0 z-50">
      <div className="text-2xl font-bold text-teal-600 flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <Activity size={32} />
        MetaAI Review
      </div>
      {isPublic && (
        <>
          <nav className="hidden md:flex gap-8 text-slate-600 font-medium">
            <button onClick={() => scrollToSection('features')} className="hover:text-teal-600">Features</button>
            <button onClick={() => scrollToSection('how-it-works')} className="hover:text-teal-600">How It Works</button>
            <button onClick={() => scrollToSection('pricing')} className="hover:text-teal-600">Pricing</button>
            <button onClick={() => scrollToSection('resources')} className="hover:text-teal-600">Resources</button>
          </nav>
          <div className="flex gap-4 items-center">
            <button onClick={onLogin} className="text-slate-600 font-medium hover:text-teal-600">Log In</button>
            <button onClick={onSignup} className="bg-teal-600 text-white px-5 py-2.5 rounded-lg font-bold hover:bg-teal-700 transition shadow-sm">
              Sign Up Free
            </button>
          </div>
        </>
      )}
    </header>
  );
};

const Footer: React.FC = () => (
  <footer className="bg-slate-900 text-slate-400 py-12 px-8">
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
      <div>
        <div className="flex items-center gap-2 font-bold text-xl text-teal-400 mb-4">
          <Activity /> MetaAI Review
        </div>
        <p className="text-sm">Accelerating evidence synthesis with artificial intelligence.</p>
      </div>
      <div>
        <h4 className="font-bold text-white mb-4">Product</h4>
        <ul className="space-y-2 text-sm">
          <li><a href="#" className="hover:text-white">Features</a></li>
          <li><a href="#" className="hover:text-white">Pricing</a></li>
          <li><a href="#" className="hover:text-white">Enterprise</a></li>
        </ul>
      </div>
      <div>
        <h4 className="font-bold text-white mb-4">Resources</h4>
        <ul className="space-y-2 text-sm">
          <li><a href="#" className="hover:text-white">Documentation</a></li>
          <li><a href="#" className="hover:text-white">Guides</a></li>
          <li><a href="#" className="hover:text-white">API</a></li>
        </ul>
      </div>
      <div>
        <h4 className="font-bold text-white mb-4">Legal</h4>
        <ul className="space-y-2 text-sm">
          <li><a href="#" className="hover:text-white">Privacy</a></li>
          <li><a href="#" className="hover:text-white">Terms</a></li>
        </ul>
      </div>
    </div>
    <div className="border-t border-slate-800 pt-8 text-center text-sm">
      © {new Date().getFullYear()} MetaAI Review. All rights reserved.
    </div>
  </footer>
);

const LandingPage: React.FC<{ onLogin: () => void; onSignup: () => void; onDemo: () => void }> = ({ onLogin, onSignup, onDemo }) => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-white font-sans scroll-smooth">
      <Header onLogin={onLogin} onSignup={onSignup} />

      {/* Hero Section */}
      <section className="px-8 py-24 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div className="space-y-8">
          <h1 className="text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight">
            Accelerate your Systematic Review with <span className="text-teal-600">AI</span>
          </h1>
          <p className="text-xl text-slate-600 leading-relaxed max-w-lg">
            From PRISMA screening to bibliometric analysis. Upload your bibliography and let our AI handle inclusion, coding, and visualization.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button onClick={onSignup} className="bg-teal-600 text-white px-8 py-4 rounded-lg font-bold text-lg shadow-lg hover:bg-teal-700 hover:shadow-xl transition flex items-center justify-center gap-2">
              Start Free Trial <ArrowRight size={20} />
            </button>
            <button onClick={onDemo} className="bg-white text-slate-700 border border-slate-300 px-8 py-4 rounded-lg font-bold text-lg hover:bg-slate-50 transition flex items-center justify-center gap-2">
              <Play size={20} fill="currentColor" className="text-slate-500" /> View Demo
            </button>
          </div>
          <p className="text-sm text-slate-400">No credit card required for trial.</p>
        </div>
        <div className="relative group">
          <div className="absolute -inset-4 bg-gradient-to-r from-teal-200 to-indigo-200 rounded-2xl opacity-50 blur-3xl group-hover:opacity-75 transition duration-1000"></div>
          <div className="relative bg-slate-50 rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-slate-400 p-3 text-xs flex gap-2">
               <div className="flex gap-1.5">
                 <div className="w-3 h-3 rounded-full bg-red-500"></div>
                 <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500"></div>
               </div>
               <span className="ml-2">MetaAI Review Dashboard</span>
            </div>
            <img 
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="Dashboard Preview" 
              className="w-full h-auto opacity-90"
            />
          </div>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section id="features" className="bg-slate-50 py-24 px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-24">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 mb-6">All your systematic review workflows in one AI platform</h2>
            <p className="text-lg text-slate-600">From PRISMA screening to qualitative coding and bibliometrics – one workspace for your entire evidence synthesis.</p>
          </div>

          {/* Feature 1: AI Screening */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4">
                <Search size={28} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">AI-powered PRISMA screening</h3>
              <ul className="space-y-4 text-slate-600">
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Bulk title & abstract screening:</strong> Upload thousands of records, let AI score relevance.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Transparent reasoning:</strong> AI explains why a paper is included or excluded.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Custom criteria:</strong> Define year, study type, and population to guide the AI.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Full audit trail:</strong> Track every decision for your PRISMA report.</span></li>
              </ul>
            </div>
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 relative">
              <div className="absolute top-4 right-4 bg-teal-50 border border-teal-200 text-teal-700 px-3 py-1 rounded text-xs font-bold">
                Funnel: 1200 → 50
              </div>
              <div className="space-y-3 mt-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded border border-slate-100">
                    <div className={`w-2 h-10 rounded ${i === 2 ? 'bg-red-400' : 'bg-green-400'}`}></div>
                    <div className="flex-1">
                      <div className="h-3 bg-slate-200 rounded w-3/4 mb-2"></div>
                      <div className="h-2 bg-slate-200 rounded w-1/2"></div>
                    </div>
                    <div className={`text-xs font-bold ${i === 2 ? 'text-red-500' : 'text-green-600'}`}>
                      {i === 2 ? 'Exclude' : 'Include'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Feature 2: Coding */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 bg-white rounded-xl shadow-lg border border-slate-200 p-6 flex gap-4">
              <div className="flex-1 space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase">Abstract</div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  The study reveals that <span className="bg-yellow-200">project-based learning significantly improves</span> student retention in STEM subjects. However, <span className="bg-yellow-200">teacher training remains a barrier</span>.
                </p>
              </div>
              <div className="w-1/3 space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase">AI Codes</div>
                <span className="block px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">Student Retention</span>
                <span className="block px-2 py-1 bg-red-100 text-red-700 text-xs rounded">Barrier: Training</span>
              </div>
            </div>
            <div className="order-1 lg:order-2 space-y-6">
              <div className="w-14 h-14 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-4">
                <CodeIcon size={28} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Smart qualitative coding & clustering</h3>
              <ul className="space-y-4 text-slate-600">
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Auto-quote extraction:</strong> Highlight key concepts instantly.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>AI-suggested open codes:</strong> Get code suggestions based on context.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Axial codes & themes:</strong> Automatically group related codes into themes.</span></li>
              </ul>
            </div>
          </div>

          {/* Feature 3: Bibliometrics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center mb-4">
                <Globe size={28} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Bibliometric intelligence</h3>
              <ul className="space-y-4 text-slate-600">
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Author & affiliation mapping:</strong> Visualize global research distribution.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Network graphs:</strong> Analyze co-authorship and citation networks.</span></li>
                <li className="flex gap-3"><Check className="text-teal-600 flex-shrink-0" /> <span><strong>Trend analysis:</strong> Track topic evolution over time.</span></li>
              </ul>
            </div>
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 flex flex-col items-center justify-center">
              <div className="w-full h-32 bg-slate-100 rounded mb-4 flex items-center justify-center text-slate-400 text-xs">
                [ Interactive World Map ]
              </div>
              <div className="w-full h-24 bg-slate-100 rounded flex items-center justify-center text-slate-400 text-xs">
                [ Network Graph ]
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- HOW IT WORKS SECTION --- */}
      <section id="how-it-works" className="bg-white py-24 px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
             <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 mb-4">From upload to PRISMA-ready in six steps</h2>
             <p className="text-lg text-slate-600">A guided workflow that follows PRISMA and best practices in evidence synthesis.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-8">
            {[
              { icon: <UploadStep />, title: "1. Import", desc: "Upload RIS, BibTeX, or CSV." },
              { icon: <Shield size={32} className="text-indigo-500" />, title: "2. Deduplicate", desc: "Auto-detect duplicates." },
              { icon: <Search size={32} className="text-blue-500" />, title: "3. Screen", desc: "AI-assisted screening." },
              { icon: <FileText size={32} className="text-purple-500" />, title: "4. Full Text", desc: "Assess eligibility." },
              { icon: <CodeIcon size={32} className="text-pink-500" />, title: "5. Code & Cluster", desc: "Extract themes." },
              { icon: <BarChart size={32} className="text-teal-500" />, title: "6. Report", desc: "Export PRISMA & charts." },
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col items-center text-center group">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-4 group-hover:scale-110 transition shadow-sm">
                  {step.icon}
                </div>
                <h4 className="font-bold text-slate-800 mb-2">{step.title}</h4>
                <p className="text-sm text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- PRICING SECTION --- */}
      <section id="pricing" className="bg-slate-900 py-24 px-8 scroll-mt-20 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-extrabold mb-4">Simple pricing for every team</h2>
            <p className="text-lg text-slate-400">Start free, upgrade only when you need more records, collaborators, and AI minutes.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Free Plan */}
            <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700 flex flex-col">
              <div className="mb-4">
                <span className="bg-slate-700 text-slate-300 text-xs font-bold px-3 py-1 rounded-full">STARTER</span>
              </div>
              <h3 className="text-3xl font-bold mb-2">Free</h3>
              <p className="text-slate-400 mb-8 text-sm">For small projects and trying out the workflow.</p>
              <div className="space-y-4 mb-8 flex-1">
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Up to 300 records / project</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> 1 Active Project</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Basic AI Screening</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Manual Coding Tools</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> CSV Export</li>
              </div>
              <button onClick={onSignup} className="w-full py-3 rounded-lg border border-slate-600 font-bold hover:bg-slate-700 transition">Get Started</button>
            </div>

            {/* Pro Plan */}
            <div className="bg-gradient-to-b from-teal-900 to-slate-900 rounded-2xl p-8 border border-teal-500 relative flex flex-col transform scale-105 shadow-2xl">
              <div className="absolute top-0 right-0 bg-teal-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-lg">POPULAR</div>
              <div className="mb-4">
                <span className="bg-teal-900/50 text-teal-300 text-xs font-bold px-3 py-1 rounded-full">INDIVIDUAL</span>
              </div>
              <h3 className="text-3xl font-bold mb-2">$29 <span className="text-lg font-normal text-slate-400">/mo</span></h3>
              <p className="text-teal-200/80 mb-8 text-sm">For researchers running full systematic reviews.</p>
              <div className="space-y-4 mb-8 flex-1">
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> <strong>Unlimited records</strong></li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> 10 Active Projects</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Full AI Screening & Coding</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Theme Clustering & Maps</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-teal-400" /> Priority Support</li>
              </div>
              <button onClick={onSignup} className="w-full py-3 rounded-lg bg-teal-500 text-white font-bold hover:bg-teal-600 transition shadow-lg">Start Free Trial</button>
              <p className="text-center text-xs text-slate-500 mt-3">14-day free trial, no credit card</p>
            </div>

            {/* Team Plan */}
            <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700 flex flex-col">
              <div className="mb-4">
                <span className="bg-purple-900/50 text-purple-300 text-xs font-bold px-3 py-1 rounded-full">TEAMS</span>
              </div>
              <h3 className="text-3xl font-bold mb-2">Custom</h3>
              <p className="text-slate-400 mb-8 text-sm">For research groups, labs, and libraries.</p>
              <div className="space-y-4 mb-8 flex-1">
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-purple-400" /> 5+ Seats</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-purple-400" /> Unlimited Projects</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-purple-400" /> Shared Codebook & Library</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-purple-400" /> SSO & Advanced Permissions</li>
                <li className="flex items-center gap-3 text-sm"><Check size={16} className="text-purple-400" /> Dedicated Onboarding</li>
              </div>
              <button className="w-full py-3 rounded-lg border border-slate-600 font-bold hover:bg-slate-700 transition">Contact Sales</button>
            </div>
          </div>
        </div>
      </section>

      {/* --- RESOURCES SECTION --- */}
      <section id="resources" className="bg-slate-50 py-24 px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 mb-4">Learn, implement, publish</h2>
            <p className="text-lg text-slate-600">Guides, templates, and resources tailored for your research journey.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20">
            {/* Guides */}
            <div>
              <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <FileText className="text-teal-600" /> Guides & Tutorials
              </h3>
              <div className="space-y-4">
                {[
                  "Getting started with MetaAI Review",
                  "Designing inclusion & exclusion criteria with AI",
                  "Best practices for PRISMA compliant workflows",
                  "Qualitative coding basics for systematic reviews",
                  "Introduction to bibliometric analysis"
                ].map((title, i) => (
                  <div key={i} className="bg-white p-4 rounded-lg border border-slate-200 hover:shadow-md transition cursor-pointer flex justify-between items-center group">
                    <span className="text-slate-700 font-medium group-hover:text-teal-600 transition">{title}</span>
                    <ArrowRight size={16} className="text-slate-300 group-hover:text-teal-600" />
                  </div>
                ))}
              </div>
            </div>

            {/* Templates */}
            <div>
               <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Layers className="text-teal-600" /> Templates & Checklists
              </h3>
               <div className="grid grid-cols-2 gap-4">
                 {[
                   { name: "Data Extraction Sheet", type: "XLSX" },
                   { name: "Codebook Template", type: "DOCX" },
                   { name: "PRISMA Checklist", type: "PDF" },
                   { name: "Reporting Template", type: "DOCX" }
                 ].map((t, i) => (
                   <div key={i} className="bg-white p-6 rounded-lg border border-slate-200 text-center hover:border-teal-400 transition cursor-pointer group">
                     <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center mx-auto mb-3 text-xs font-bold text-slate-500 group-hover:bg-teal-50 group-hover:text-teal-600">{t.type}</div>
                     <p className="font-medium text-slate-800 text-sm mb-2">{t.name}</p>
                     <span className="text-xs text-teal-600 font-bold flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition">
                       <Download size={12} /> Download
                     </span>
                   </div>
                 ))}
               </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="max-w-3xl mx-auto">
            <h3 className="text-2xl font-bold text-slate-800 mb-8 text-center">Frequently Asked Questions</h3>
            <div className="space-y-4">
              {[
                { q: "Does MetaAI Review replace human reviewers?", a: "No. Our AI acts as a second screener to augment your workflow, prioritize articles, and reduce workload. Final decisions always rest with the researcher." },
                { q: "Is my data secure?", a: "Yes. All data is encrypted in transit and at rest. We adhere to strict privacy standards and your project data is never used to train public models without consent." },
                { q: "Can I export my data if I cancel?", a: "Absolutely. You can export all your screening decisions, codes, and bibliometric data to CSV, Excel, or RIS formats at any time." },
              ].map((faq, i) => (
                <div key={i} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <button onClick={() => toggleFaq(i)} className="w-full flex justify-between items-center p-5 text-left font-medium text-slate-800 hover:bg-slate-50">
                    {faq.q}
                    {activeFaq === i ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                  </button>
                  {activeFaq === i && (
                    <div className="p-5 pt-0 text-slate-600 text-sm leading-relaxed border-t border-slate-100 mt-2">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

const SignUpPage: React.FC<{ onComplete: (user: User) => void; onLoginClick: () => void }> = ({ onComplete, onLoginClick }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    organization: '',
    role: 'Researcher',
    plan: 'trial'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName) newErrors.fullName = "Full name is required";
    if (!formData.email.includes('@')) newErrors.email = "Invalid email address";
    if (formData.password.length < 8) newErrors.password = "Password must be at least 8 characters";
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      setIsLoading(true);
      const newUser: User = {
        id: `u-${Date.now()}`,
        name: formData.fullName,
        email: formData.email,
        role: UserRole.RESEARCHER, // Simplified for this demo
        plan: formData.plan === 'free' ? 'free' : 'pro',
        organization: formData.organization
      };
      
      const res = await db.signup(newUser);
      setIsLoading(false);
      
      if (res.success && res.user) {
        onComplete(res.user);
      } else {
        alert("Signup failed");
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Brand */}
        <div className="bg-slate-900 text-white p-12 md:w-2/5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 font-bold text-2xl mb-8 text-teal-400">
              <Activity /> MetaAI Review
            </div>
            <h2 className="text-3xl font-bold mb-6">Join thousands of researchers</h2>
            <ul className="space-y-4 text-slate-300">
              <li className="flex items-center gap-3"><Check className="text-teal-400" /> Automated PRISMA generation</li>
              <li className="flex items-center gap-3"><Check className="text-teal-400" /> AI-assisted screening</li>
              <li className="flex items-center gap-3"><Check className="text-teal-400" /> Collaborative coding</li>
            </ul>
          </div>
          <p className="text-xs text-slate-500 mt-8">© 2024 MetaAI Review. All rights reserved.</p>
        </div>

        {/* Right Side: Form */}
        <div className="p-12 md:w-3/5">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Create your account</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input 
                type="text" 
                className={`w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-teal-500 ${errors.fullName ? 'border-red-500' : 'border-slate-300'}`}
                value={formData.fullName}
                onChange={e => setFormData({...formData, fullName: e.target.value})}
              />
              {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <input 
                type="email" 
                className={`w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-teal-500 ${errors.email ? 'border-red-500' : 'border-slate-300'}`}
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input 
                  type="password" 
                  className={`w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-teal-500 ${errors.password ? 'border-red-500' : 'border-slate-300'}`}
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                />
                {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
                <input 
                  type="password" 
                  className={`w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-teal-500 ${errors.confirmPassword ? 'border-red-500' : 'border-slate-300'}`}
                  value={formData.confirmPassword}
                  onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                />
                {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Organization (Optional)</label>
              <input 
                type="text" 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-500"
                value={formData.organization}
                onChange={e => setFormData({...formData, organization: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
              <select 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value})}
              >
                <option>Researcher</option>
                <option>Graduate Student</option>
                <option>Librarian</option>
                <option>Other</option>
              </select>
            </div>

            <div className="py-2">
              <label className="block text-sm font-medium text-slate-700 mb-2">Select Plan</label>
              <div className="flex gap-4">
                <label className={`flex-1 border rounded-lg p-3 cursor-pointer transition ${formData.plan === 'free' ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600' : 'border-slate-200'}`}>
                  <input type="radio" name="plan" value="free" className="hidden" checked={formData.plan === 'free'} onChange={() => setFormData({...formData, plan: 'free'})} />
                  <div className="font-bold text-slate-800">Free</div>
                  <div className="text-xs text-slate-500">Basic features</div>
                </label>
                <label className={`flex-1 border rounded-lg p-3 cursor-pointer transition ${formData.plan === 'trial' ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600' : 'border-slate-200'}`}>
                  <input type="radio" name="plan" value="trial" className="hidden" checked={formData.plan === 'trial'} onChange={() => setFormData({...formData, plan: 'trial'})} />
                  <div className="font-bold text-slate-800">Pro Trial</div>
                  <div className="text-xs text-slate-500">14-day free trial</div>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input type="checkbox" required className="rounded text-teal-600 focus:ring-teal-500" />
              <label className="text-sm text-slate-600">I agree to the Terms of Service and Privacy Policy</label>
            </div>

            <button type="submit" disabled={isLoading} className="w-full bg-teal-600 text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition mt-4 flex justify-center">
              {isLoading ? <Loader2 className="animate-spin" /> : "Sign Up Free"}
            </button>
          </form>
          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account? <button onClick={onLoginClick} className="text-teal-600 font-medium hover:underline">Log In</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const LoginPage: React.FC<{ onComplete: (user: User) => void; onSignupClick: () => void; onForgotClick: () => void }> = ({ onComplete, onSignupClick, onForgotClick }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await db.login(email, password);
      if (res.success && res.user) {
        onComplete(res.user);
      } else {
        setError(res.message || 'Login failed');
      }
    } catch (e) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
      <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-teal-100 text-teal-600 rounded-xl mb-4">
            <Lock size={24} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Log in to MetaAI Review</h2>
          <p className="text-slate-500 mt-2">Welcome back! Please enter your details.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
           {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none" 
            />
          </div>
          <div className="flex items-center justify-between text-sm">
             <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
               <input type="checkbox" className="rounded text-teal-600 focus:ring-teal-500" /> Remember me
             </label>
             <button type="button" onClick={onForgotClick} className="text-teal-600 font-medium hover:underline">Forgot password?</button>
          </div>
          <button type="submit" disabled={isLoading} className="w-full bg-teal-600 text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition flex justify-center">
            {isLoading ? <Loader2 className="animate-spin" /> : "Log In"}
          </button>
        </form>
        <div className="mt-6 text-center text-sm text-slate-500">
          New here? <button onClick={onSignupClick} className="text-teal-600 font-medium hover:underline">Sign Up Free</button>
        </div>
      </div>
    </div>
  );
};

const ForgotPasswordPage: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
    <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-xl text-center">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Reset Password</h2>
      <p className="text-slate-500 mb-6">Enter your email and we'll send you a link to reset your password.</p>
      <input 
        type="email" 
        placeholder="Enter your email" 
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none mb-4" 
      />
      <button onClick={onBack} className="w-full bg-teal-600 text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition">
        Send Reset Link
      </button>
      <button onClick={onBack} className="mt-4 text-slate-500 hover:text-slate-700 text-sm">
        Back to Login
      </button>
    </div>
  </div>
);

// --- Settings Modal ---

const SettingsView: React.FC<{ aiConfig: AiConfig; onUpdateConfig: (c: AiConfig) => void }> = ({ aiConfig, onUpdateConfig }) => {
  const [isValidating, setIsValidating] = useState(false);
  const [testResult, setTestResult] = useState<{success: boolean, msg: string} | null>(null);

  const handleTestKey = async () => {
    setIsValidating(true);
    setTestResult(null);
    const result = await validateGeminiApiKey(aiConfig.apiKey);
    setIsValidating(false);
    
    if (result.success) {
      setTestResult({ success: true, msg: result.message });
      onUpdateConfig({ ...aiConfig, validated: true });
    } else {
      setTestResult({ success: false, msg: result.message });
      onUpdateConfig({ ...aiConfig, validated: false });
    }
  };

  return (
    <div className="p-8 max-w-2xl font-sans">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Settings</h2>
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Shield className="text-teal-600" size={20}/> API Configuration
        </h3>
        <p className="text-sm text-slate-600 mb-4">
          To enable AI features (Screening, Coding), please provide your Google Gemini API Key.
          The key is stored locally in memory for this session.
        </p>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Gemini API Key</label>
            <input 
              type="password" 
              value={aiConfig.apiKey}
              onChange={(e) => onUpdateConfig({ ...aiConfig, apiKey: e.target.value, validated: false })}
              placeholder="AIzaSy..."
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          
          <button 
            onClick={handleTestKey}
            disabled={!aiConfig.apiKey || isValidating}
            className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 ${aiConfig.validated ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {isValidating ? 'Testing...' : aiConfig.validated ? 'API Key Validated' : 'Test API Connection'}
            {aiConfig.validated && <Check size={16}/>}
            {!aiConfig.validated && !isValidating && <Zap size={16}/>}
          </button>

          {testResult && (
            <div className={`p-3 rounded-lg text-sm ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {testResult.msg}
            </div>
          )}
        </div>
        <div className="mt-4 p-4 bg-amber-50 text-amber-800 text-sm rounded-lg">
          <strong>Note:</strong> Get your key from Google AI Studio. Without this key, you cannot proceed with the data import pipeline.
        </div>
      </div>
    </div>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('landing');
  const [user, setUser] = useState<User | null>(null);
  const [activeProject, setActiveProject] = useState<Project>(EMPTY_PROJECT);
  const [aiConfig, setAiConfig] = useState<AiConfig>({ apiKey: '', validated: false, provider: 'gemini' });
  const [isAppLoading, setIsAppLoading] = useState(true);

  // Initialize DB on mount
  useEffect(() => {
    const initApp = async () => {
      // Simulate checking for session
      const currentUser = db.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        // Load default project for user for now (in real app, list projects)
        const projects = await db.getProjects();
        if (projects.length > 0) {
            setActiveProject(projects[0]);
        }
        setView('dashboard');
      }
      setIsAppLoading(false);
    };
    initApp();
  }, []);

  const handleLoginSuccess = async (loggedInUser: User) => {
    setUser(loggedInUser);
    
    // Load projects from DB for this user
    const projects = await db.getProjects();
    if (projects.length > 0) {
        setActiveProject(projects[0]);
    } else {
        setActiveProject(EMPTY_PROJECT);
    }
    setView('dashboard');
  };

  const handleDemoStart = async () => {
    // For demo, we explicitly load the seeded demo project
    const projects = await db.getProjects();
    const demoProject = projects.find(p => p.id === 'demo-1');
    if (demoProject) {
        setActiveProject(demoProject);
    }
    setUser(null);
    setView('demo');
  };

  const handleLogout = () => {
    db.logout();
    setUser(null);
    setView('landing');
  };

  // Wrapper to save to DB whenever ProjectWorkspace updates the project
  const handleUpdateProject = (updatedProject: Project) => {
      setActiveProject(updatedProject);
      // Persist to DB "in background"
      db.saveProject(updatedProject).catch(err => console.error("Failed to save project", err));
  };

  if (isAppLoading) {
      return (
          <div className="h-screen w-full flex items-center justify-center bg-slate-50 text-slate-400 flex-col gap-4">
              <Loader2 className="animate-spin" size={32} />
              <p className="text-sm">Loading Database...</p>
          </div>
      );
  }

  // --- Router Logic ---

  if (view === 'landing') {
    return (
      <LandingPage 
        onLogin={() => setView('login')} 
        onSignup={() => setView('signup')} 
        onDemo={handleDemoStart}
      />
    );
  }

  if (view === 'login') {
    return (
      <LoginPage 
        onComplete={handleLoginSuccess} 
        onSignupClick={() => setView('signup')}
        onForgotClick={() => setView('forgot-password')}
      />
    );
  }

  if (view === 'signup') {
    return (
      <SignUpPage 
        onComplete={handleLoginSuccess}
        onLoginClick={() => setView('login')}
      />
    );
  }

  if (view === 'forgot-password') {
    return <ForgotPasswordPage onBack={() => setView('login')} />;
  }

  // Authenticated or Demo View
  return (
    <Layout 
      user={user} 
      onLogout={handleLogout} 
      currentView={view === 'demo' ? 'dashboard' : view} 
      onChangeView={(v) => v === 'settings' ? setView('settings') : setView('dashboard')}
      isDemo={view === 'demo'}
      onSignupClick={() => setView('signup')}
    >
      {(view === 'dashboard' || view === 'demo') && (
        <ProjectWorkspace 
          project={activeProject} 
          aiConfig={aiConfig}
          onUpdateProject={handleUpdateProject}
          isDemo={view === 'demo'}
          onSignupClick={() => setView('signup')}
        />
      )}
      {view === 'settings' && (
        <SettingsView aiConfig={aiConfig} onUpdateConfig={setAiConfig} />
      )}
    </Layout>
  );
};

export default App;
