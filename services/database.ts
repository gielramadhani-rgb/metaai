
import { User, UserRole, Project, ProjectType, ArticleStatus } from '../types';

// --- SEED DATA (Initial Data for the DB) ---

const SEED_USERS: User[] = [
  {
    id: 'u_res',
    name: 'Demo Researcher',
    email: 'user@app.com',
    role: UserRole.RESEARCHER,
    plan: 'pro',
    organization: 'University of Science'
  },
  {
    id: 'u_adm',
    name: 'System Admin',
    email: 'admin@app.com',
    role: UserRole.ADMIN,
    plan: 'institution',
    organization: 'MetaAI HQ'
  }
];

const SEED_PROJECT: Project = {
  id: 'demo-1',
  name: 'STEM Education Systematic Review (Demo)',
  type: ProjectType.SYSTEMATIC_REVIEW,
  description: 'A demonstration project reviewing STEM education trends.',
  createdAt: '2023-11-01',
  screeningCompleted: false,
  articles: Array.from({ length: 45 }, (_, i) => ({
    id: `demo-art-${i}`,
    title: [
      "Impact of Robotics in K-12 STEM Education", 
      "Virtual Reality in Science Classrooms", 
      "Gender Disparities in Engineering Programs",
      "Project-Based Learning Outcomes",
      "Teacher Professional Development in Math"
    ][i % 5] + ` (Study ${i+1})`,
    authors: ["Smith et al.", "Jones & Lee", "Garcia R.", "Kim Y.", "Wilson T."][i % 5].split(','),
    year: 2020 + (i % 5),
    journal: ["J. STEM Ed", "Comp. & Edu", "Sci. Ed. Review"][i % 3],
    abstract: "This study investigates the longitudinal effects of early intervention in STEM curriculum...",
    keywords: ["STEM", "Education", "K-12"],
    status: i < 30 ? ArticleStatus.INCLUDED : i < 40 ? ArticleStatus.EXCLUDED : ArticleStatus.UNSCREENED,
    country: ["USA", "UK", "China", "Germany", "Australia"][i % 5],
    aiReasoning: i < 30 ? "Relevant to STEM curriculum analysis." : "Outside scope of K-12 education.",
    aiConfidence: 85 + (i % 15),
    aiSuggestion: i < 30 ? 'included' : 'excluded'
  })),
  codes: [
    { id: 'dc1', name: 'Curriculum Design', color: 'bg-blue-100 text-blue-800', type: 'theme' },
    { id: 'dc2', name: 'Student Engagement', color: 'bg-green-100 text-green-800', type: 'theme' },
    { id: 'dc3', name: 'Barriers to Entry', color: 'bg-red-100 text-red-800', type: 'theme' },
    { id: 'dc4', name: 'Virtual Labs', color: 'bg-purple-100 text-purple-800', type: 'open' },
  ]
};

const DB_KEYS = {
  USERS: 'metaai_users',
  PROJECTS: 'metaai_projects',
  CURRENT_USER: 'metaai_current_user'
};

// --- DATABASE SERVICE ---

class DatabaseService {
  constructor() {
    this.init();
  }

  // Initialize DB with seed data if empty
  init() {
    if (typeof window === 'undefined') return;

    if (!localStorage.getItem(DB_KEYS.USERS)) {
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(SEED_USERS));
    }
    
    if (!localStorage.getItem(DB_KEYS.PROJECTS)) {
      localStorage.setItem(DB_KEYS.PROJECTS, JSON.stringify([SEED_PROJECT]));
    }
  }

  // --- User Auth Methods ---

  async login(email: string, password: string): Promise<{ success: boolean; user?: User; message?: string }> {
    // Simulate Network Delay
    await new Promise(resolve => setTimeout(resolve, 600));

    const users: User[] = JSON.parse(localStorage.getItem(DB_KEYS.USERS) || '[]');
    
    // Simple password check (In real app, hash passwords!)
    // For demo: user@app.com/user123 or admin@app.com/admin123
    const user = users.find(u => u.email === email);
    
    if (!user) return { success: false, message: 'User not found' };

    // Mock password validation
    const isValid = (email === 'user@app.com' && password === 'user123') || 
                    (email === 'admin@app.com' && password === 'admin123') ||
                    (password === 'password'); // generic fallback for new users

    if (isValid) {
      localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
      return { success: true, user };
    }

    return { success: false, message: 'Invalid credentials' };
  }

  async signup(newUser: User): Promise<{ success: boolean; user?: User }> {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const users: User[] = JSON.parse(localStorage.getItem(DB_KEYS.USERS) || '[]');
    const updatedUsers = [...users, newUser];
    
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(updatedUsers));
    localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(newUser));
    
    return { success: true, user: newUser };
  }

  getCurrentUser(): User | null {
    const stored = localStorage.getItem(DB_KEYS.CURRENT_USER);
    return stored ? JSON.parse(stored) : null;
  }

  logout() {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
  }

  // --- Project Methods ---

  async getProjects(): Promise<Project[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return JSON.parse(localStorage.getItem(DB_KEYS.PROJECTS) || '[]');
  }

  async getProjectById(id: string): Promise<Project | undefined> {
    const projects = await this.getProjects();
    return projects.find(p => p.id === id);
  }

  async saveProject(project: Project): Promise<Project> {
    // Simulate saving latency
    await new Promise(resolve => setTimeout(resolve, 300));

    const projects: Project[] = JSON.parse(localStorage.getItem(DB_KEYS.PROJECTS) || '[]');
    const index = projects.findIndex(p => p.id === project.id);

    if (index >= 0) {
      projects[index] = project;
    } else {
      projects.push(project);
    }

    localStorage.setItem(DB_KEYS.PROJECTS, JSON.stringify(projects));
    return project;
  }

  async createProject(project: Project): Promise<Project> {
     return this.saveProject(project);
  }
}

export const db = new DatabaseService();
