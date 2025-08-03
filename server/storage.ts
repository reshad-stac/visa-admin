import { type Client, type InsertClient, type Application, type InsertApplication, type Document, type InsertDocument, type ApplicationWithClient, type ClientWithApplications } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Client operations
  createClient(client: InsertClient): Promise<Client>;
  getClient(id: string): Promise<Client | undefined>;
  getClients(): Promise<Client[]>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: string): Promise<boolean>;
  
  // Application operations
  createApplication(application: InsertApplication): Promise<Application>;
  getApplication(id: string): Promise<Application | undefined>;
  getApplications(): Promise<Application[]>;
  getApplicationsWithClients(): Promise<ApplicationWithClient[]>;
  getApplicationsByClient(clientId: string): Promise<Application[]>;
  updateApplication(id: string, application: Partial<InsertApplication>): Promise<Application | undefined>;
  deleteApplication(id: string): Promise<boolean>;
  updateApplicationStatus(id: string, status: string, notes?: string): Promise<Application | undefined>;
  
  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsByApplication(applicationId: string): Promise<Document[]>;
  deleteDocument(id: string): Promise<boolean>;
  
  // Analytics
  getApplicationStats(): Promise<{
    total: number;
    pending: number;
    underReview: number;
    approved: number;
    rejected: number;
    approvedToday: number;
  }>;
  
  getClientStats(): Promise<{
    total: number;
    newThisWeek: number;
  }>;
}

export class MemStorage implements IStorage {
  private clients: Map<string, Client>;
  private applications: Map<string, Application>;
  private documents: Map<string, Document>;

  constructor() {
    this.clients = new Map();
    this.applications = new Map();
    this.documents = new Map();
  }

  // Client operations
  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = randomUUID();
    const now = new Date();
    const client: Client = {
      ...insertClient,
      id,
      phone: insertClient.phone || null,
      dateOfBirth: insertClient.dateOfBirth || null,
      nationality: insertClient.nationality || null,
      passportNumber: insertClient.passportNumber || null,
      createdAt: now,
      updatedAt: now,
    };
    this.clients.set(id, client);
    return client;
  }

  async getClient(id: string): Promise<Client | undefined> {
    return this.clients.get(id);
  }

  async getClients(): Promise<Client[]> {
    return Array.from(this.clients.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async updateClient(id: string, updateData: Partial<InsertClient>): Promise<Client | undefined> {
    const client = this.clients.get(id);
    if (!client) return undefined;

    const updatedClient: Client = {
      ...client,
      ...updateData,
      updatedAt: new Date(),
    };
    this.clients.set(id, updatedClient);
    return updatedClient;
  }

  async deleteClient(id: string): Promise<boolean> {
    return this.clients.delete(id);
  }

  // Application operations
  async createApplication(insertApplication: InsertApplication): Promise<Application> {
    const id = randomUUID();
    const now = new Date();
    const application: Application = {
      ...insertApplication,
      id,
      status: insertApplication.status || "pending",
      documents: insertApplication.documents || [],
      notes: insertApplication.notes || null,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
      reviewedAt: null,
    };
    this.applications.set(id, application);
    return application;
  }

  async getApplication(id: string): Promise<Application | undefined> {
    return this.applications.get(id);
  }

  async getApplications(): Promise<Application[]> {
    return Array.from(this.applications.values()).sort((a, b) => 
      new Date(b.submittedAt!).getTime() - new Date(a.submittedAt!).getTime()
    );
  }

  async getApplicationsWithClients(): Promise<ApplicationWithClient[]> {
    const applications = await this.getApplications();
    const result: ApplicationWithClient[] = [];
    
    for (const application of applications) {
      const client = await this.getClient(application.clientId);
      if (client) {
        result.push({ ...application, client });
      }
    }
    
    return result;
  }

  async getApplicationsByClient(clientId: string): Promise<Application[]> {
    return Array.from(this.applications.values())
      .filter(app => app.clientId === clientId)
      .sort((a, b) => new Date(b.submittedAt!).getTime() - new Date(a.submittedAt!).getTime());
  }

  async updateApplication(id: string, updateData: Partial<InsertApplication>): Promise<Application | undefined> {
    const application = this.applications.get(id);
    if (!application) return undefined;

    const updatedApplication: Application = {
      ...application,
      ...updateData,
      updatedAt: new Date(),
    };
    this.applications.set(id, updatedApplication);
    return updatedApplication;
  }

  async deleteApplication(id: string): Promise<boolean> {
    return this.applications.delete(id);
  }

  async updateApplicationStatus(id: string, status: string, notes?: string): Promise<Application | undefined> {
    const application = this.applications.get(id);
    if (!application) return undefined;

    const updatedApplication: Application = {
      ...application,
      status,
      notes: notes || application.notes,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    };
    this.applications.set(id, updatedApplication);
    return updatedApplication;
  }

  // Document operations
  async createDocument(insertDocument: InsertDocument): Promise<Document> {
    const id = randomUUID();
    const document: Document = {
      ...insertDocument,
      id,
      fileSize: insertDocument.fileSize || null,
      uploadedAt: new Date(),
    };
    this.documents.set(id, document);
    return document;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getDocumentsByApplication(applicationId: string): Promise<Document[]> {
    return Array.from(this.documents.values())
      .filter(doc => doc.applicationId === applicationId)
      .sort((a, b) => new Date(b.uploadedAt!).getTime() - new Date(a.uploadedAt!).getTime());
  }

  async deleteDocument(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }

  // Analytics
  async getApplicationStats() {
    const applications = Array.from(this.applications.values());
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const approvedToday = applications.filter(app => 
      app.status === 'approved' && 
      app.reviewedAt && 
      new Date(app.reviewedAt) >= today
    ).length;

    return {
      total: applications.length,
      pending: applications.filter(app => app.status === 'pending').length,
      underReview: applications.filter(app => app.status === 'under_review').length,
      approved: applications.filter(app => app.status === 'approved').length,
      rejected: applications.filter(app => app.status === 'rejected').length,
      approvedToday,
    };
  }

  async getClientStats() {
    const clients = Array.from(this.clients.values());
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const newThisWeek = clients.filter(client => 
      client.createdAt && new Date(client.createdAt) >= oneWeekAgo
    ).length;

    return {
      total: clients.length,
      newThisWeek,
    };
  }
}

export const storage = new MemStorage();
