import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Trash2, Edit, Plus, Eye, FileText, User, Globe, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VisaApplication {
  id: number;
  country: {
    id: number;
    name: string;
    image: string | null;
  };
  visa_type: {
    id: number;
    name: string;
    image: string | null;
    required_documents: RequiredDocument[];
  };
  user: {
    id: number;
    username: string;
  };
  status: 'pending' | 'approved' | 'rejected' | 'under_review';
  admin_notes: string;
  rejection_reason: string;
  created_at: string;
  updated_at: string;
}

interface RequiredDocument {
  id: number;
  document_name: string;
  description: string;
  document_file: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'not_uploaded';
  admin_notes: string;
  rejection_reason: string;
}

interface Country {
  id: number;
  name: string;
  image: string | null;
}

interface VisaType {
  id: number;
  name: string;
  image: string | null;
}

interface User {
  id: number;
  username: string;
  email?: string;
}

const applicationFormSchema = z.object({
  country_id: z.string().min(1, "Country is required"),
  visa_type_id: z.string().min(1, "Visa type is required"),
  user_id: z.string().min(1, "User is required"),
  status: z.enum(['pending', 'approved', 'rejected', 'under_review']).default('pending'),
  admin_notes: z.string().optional().default(""),
  rejection_reason: z.string().optional().default(""),
});

type ApplicationFormData = z.infer<typeof applicationFormSchema>;

const getStatusColor = (status: string) => {
  switch (status) {
    case 'approved': return 'bg-green-100 text-green-800';
    case 'rejected': return 'bg-red-100 text-red-800';
    case 'under_review': return 'bg-yellow-100 text-yellow-800';
    case 'pending': return 'bg-gray-100 text-gray-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'approved': return <CheckCircle className="w-4 h-4" />;
    case 'rejected': return <XCircle className="w-4 h-4" />;
    case 'under_review': return <AlertCircle className="w-4 h-4" />;
    case 'pending': return <Clock className="w-4 h-4" />;
    default: return <Clock className="w-4 h-4" />;
  }
};

export default function VisaApplications() {
  const [location, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState<VisaApplication | null>(null);
  const [viewingApplication, setViewingApplication] = useState<VisaApplication | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const { toast } = useToast();

  // Check if we have authentication token
  const token = localStorage.getItem('visa_admin_token');
  if (!token) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-600">Authentication required. Please log in to access visa applications.</p>
          <Button onClick={() => setLocation("/login")} className="mt-4">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  const { data: applicationsResponse, isLoading, error } = useQuery({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-applications"],
    enabled: !!token,
    retry: (failureCount, error) => {
      if (error?.message?.includes('401') || error?.message?.includes('403')) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Handle the API response structure safely
  const applications = (applicationsResponse as any)?.Applications || [];

  // Fetch data for dropdowns
  const { data: countriesResponse } = useQuery({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "countries"],
    enabled: !!token,
  });
  const countries = Array.isArray(countriesResponse) ? countriesResponse : [];

  const { data: visaTypesResponse } = useQuery({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-types"],
    enabled: !!token,
  });
  // Extract visa types from countries response since that's the structure we're getting
  const visaTypes = Array.isArray(visaTypesResponse) 
    ? visaTypesResponse.flatMap((country: any) => country.types || [])
    : [];

  const { data: usersResponse } = useQuery({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "users"],
    enabled: !!token,
  });
  // Create a user list based on actual users from applications data
  const users = [
    { id: 1, username: "reshad" },
    ...Array.from(new Set(applications.map((app: any) => app.user)))
      .filter((user: any) => user && user.id !== 1)
  ];

  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      country_id: "",
      visa_type_id: "",
      user_id: "",
      status: "pending",
      admin_notes: "",
      rejection_reason: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ApplicationFormData) => {
      console.log("Create request data:", data);
      const response = await apiRequest("POST", `https://spring.rexhad.co/api/admin/visa-applications/`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-applications"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Success", description: "Visa application created successfully" });
    },
    onError: (error: any) => {
      console.error("Create error:", error);
      toast({ title: "Error", description: `Failed to create visa application: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ApplicationFormData }) => {
      console.log("Update request data:", data);
      const response = await apiRequest("PUT", `https://spring.rexhad.co/api/admin/visa-applications/${id}/`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-applications"] });
      setIsDialogOpen(false);
      setEditingApplication(null);
      form.reset();
      toast({ title: "Success", description: "Visa application updated successfully" });
    },
    onError: (error: any) => {
      console.error("Update error:", error);
      toast({ title: "Error", description: `Failed to update visa application: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/visa-applications/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-applications"] });
      toast({ title: "Success", description: "Visa application deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete visa application: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: ApplicationFormData) => {
    if (editingApplication) {
      updateMutation.mutate({ id: editingApplication.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (application: VisaApplication) => {
    setEditingApplication(application);
    form.setValue("country_id", application.country.id.toString());
    form.setValue("visa_type_id", application.visa_type.id.toString());
    form.setValue("user_id", application.user.id.toString());
    form.setValue("status", application.status);
    form.setValue("admin_notes", application.admin_notes || "");
    form.setValue("rejection_reason", application.rejection_reason || "");
    setIsDialogOpen(true);
  };

  const handleView = (application: VisaApplication) => {
    setViewingApplication(application);
    setIsViewDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this visa application?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingApplication(null);
    form.reset();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6" />
            Visa Applications
          </h1>
          <p className="text-slate-600">Manage and review all visa applications</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          if (!open) {
            handleDialogClose();
          } else {
            setIsDialogOpen(true);
          }
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-application">
              <Plus className="w-4 h-4 mr-2" />
              Add Application
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingApplication ? "Edit Application" : "Add New Visa Application"}</DialogTitle>
              <DialogDescription>
                {editingApplication ? "Update the visa application details" : "Create a new visa application"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="country_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-country">
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {countries.map((country) => (
                              <SelectItem key={country.id} value={country.id.toString()}>
                                {country.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="visa_type_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Visa Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-visa-type">
                              <SelectValue placeholder="Select visa type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {visaTypes.map((visaType) => (
                              <SelectItem key={visaType.id} value={visaType.id.toString()}>
                                {visaType.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="user_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Applicant</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-user">
                              <SelectValue placeholder="Select applicant" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {users.map((user) => (
                              <SelectItem key={user.id} value={user.id.toString()}>
                                {user.username}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-status">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="under_review">Under Review</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="admin_notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Admin Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add any admin notes or comments..."
                          {...field}
                          data-testid="input-admin-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="rejection_reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rejection Reason</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter rejection reason if applicable..."
                          {...field}
                          data-testid="input-rejection-reason"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDialogClose}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-application"
                  >
                    {editingApplication ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* View Application Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Application Details</DialogTitle>
              <DialogDescription>
                Complete application information and document status
              </DialogDescription>
            </DialogHeader>
            
            {viewingApplication && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Applicant</label>
                      <p className="text-lg font-semibold flex items-center gap-2">
                        <User className="w-4 h-4" />
                        {viewingApplication.user.username}
                      </p>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-600">Country</label>
                      <p className="text-lg font-semibold flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        {viewingApplication.country.name}
                      </p>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-600">Visa Type</label>
                      <p className="text-lg font-semibold flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        {viewingApplication.visa_type.name}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Status</label>
                      <Badge className={`${getStatusColor(viewingApplication.status)} flex items-center gap-1 w-fit`}>
                        {getStatusIcon(viewingApplication.status)}
                        {viewingApplication.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-600">Application Date</label>
                      <p className="text-sm">{formatDate(viewingApplication.created_at)}</p>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-600">Last Updated</label>
                      <p className="text-sm">{formatDate(viewingApplication.updated_at)}</p>
                    </div>
                  </div>
                </div>
                
                {viewingApplication.admin_notes && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Admin Notes</label>
                    <p className="text-sm bg-gray-50 p-3 rounded border">{viewingApplication.admin_notes}</p>
                  </div>
                )}
                
                {viewingApplication.rejection_reason && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Rejection Reason</label>
                    <p className="text-sm bg-red-50 p-3 rounded border text-red-700">{viewingApplication.rejection_reason}</p>
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-gray-600 mb-3 block">Required Documents</label>
                  <div className="space-y-3">
                    {viewingApplication.visa_type.required_documents?.map((doc) => (
                      <div key={doc.id} className="border rounded p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{doc.document_name}</h4>
                          <Badge className={`${getStatusColor(doc.status)} flex items-center gap-1`}>
                            {getStatusIcon(doc.status)}
                            {doc.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                        
                        {doc.description && (
                          <p className="text-sm text-gray-600 mb-2">{doc.description}</p>
                        )}
                        
                        {doc.document_file && (
                          <div className="mb-2">
                            <a 
                              href={doc.document_file} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              View Document
                            </a>
                          </div>
                        )}
                        
                        {doc.admin_notes && (
                          <div className="mb-2">
                            <label className="text-xs font-medium text-gray-500">Admin Notes:</label>
                            <p className="text-sm bg-gray-50 p-2 rounded">{doc.admin_notes}</p>
                          </div>
                        )}
                        
                        {doc.rejection_reason && (
                          <div>
                            <label className="text-xs font-medium text-red-500">Rejection Reason:</label>
                            <p className="text-sm bg-red-50 p-2 rounded text-red-700">{doc.rejection_reason}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Visa Applications</CardTitle>
          <CardDescription>Manage and review visa applications from all applicants</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Loading visa applications...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-red-300" />
              <p>Failed to load visa applications</p>
              <p className="text-sm">Error: {error.message}</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>No visa applications found.</p>
              <p className="text-sm">Create the first application to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Visa Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((application: VisaApplication) => (
                  <TableRow key={application.id} data-testid={`row-application-${application.id}`}>
                    <TableCell className="font-medium">#{application.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        {application.user.username}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {application.country.image && (
                          <img 
                            src={application.country.image} 
                            alt={application.country.name}
                            className="w-6 h-4 object-cover rounded border"
                          />
                        )}
                        {application.country.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {application.visa_type.image && (
                          <img 
                            src={application.visa_type.image} 
                            alt={application.visa_type.name}
                            className="w-6 h-4 object-cover rounded border"
                          />
                        )}
                        {application.visa_type.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(application.status)} flex items-center gap-1 w-fit`}>
                        {getStatusIcon(application.status)}
                        {application.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(application.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleView(application)}
                          data-testid={`button-view-${application.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(application)}
                          data-testid={`button-edit-${application.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(application.id)}
                          data-testid={`button-delete-${application.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}