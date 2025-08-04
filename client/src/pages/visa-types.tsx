import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, Edit, Plus, Upload, ArrowLeft, FileText, Globe } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VisaType {
  id: number;
  name: string;
  headings: string;
  image: string | null;
  process_ids: string;
  overview_ids: string;
  note_ids: string;
  required_document_ids: string;
  created_at: string;
  updated_at: string;
}

interface AttributeItem {
  id: number;
  title?: string;
  description?: string;
  points?: string;
  overview?: string;
  notes?: string;
  document_name?: string;
  created_at: string;
  updated_at: string;
}

const visaTypeFormSchema = z.object({
  name: z.string().min(1, "Visa type name is required"),
  headings: z.string().min(1, "Headings are required"),
  process_ids: z.array(z.string()).optional().default([]),
  overview_ids: z.array(z.string()).optional().default([]),
  note_ids: z.array(z.string()).optional().default([]),
  required_document_ids: z.array(z.string()).optional().default([]),
});

type VisaTypeFormData = z.infer<typeof visaTypeFormSchema>;

// Mini dialog for creating new attribute items
interface CreateAttributeDialogProps {
  type: 'process' | 'overview' | 'note' | 'document';
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function CreateAttributeDialog({ type, isOpen, onClose, onCreated }: CreateAttributeDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const { toast } = useToast();

  const getEndpoint = () => {
    switch (type) {
      case 'process': return 'visa-process';
      case 'overview': return 'visa-overview';
      case 'note': return 'notes';
      case 'document': return 'required-documents';
    }
  };

  const getTypeLabel = () => {
    switch (type) {
      case 'process': return 'Visa Process';
      case 'overview': return 'Visa Overview';
      case 'note': return 'Note';
      case 'document': return 'Required Document';
    }
  };

  const getFieldName = () => {
    switch (type) {
      case 'process': return 'points';
      case 'overview': return 'overview';
      case 'note': return 'notes';
      case 'document': return 'document_name';
    }
  };

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, string>) => {
      const token = localStorage.getItem('visa_admin_token');
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      const response = await fetch(`https://spring.rexhad.co/api/admin/${getEndpoint()}/`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${response.statusText} - ${errorText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: `${getTypeLabel()} created successfully` });
      onCreated();
      setTitle("");
      setDescription("");
      onClose();
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create ${getTypeLabel().toLowerCase()}: ${error.message}`, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    const fieldName = getFieldName();
    const data: Record<string, string> = {};
    data[fieldName] = title.trim();
    
    if (description.trim()) {
      data.description = description.trim();
    }
    
    createMutation.mutate(data);
  };

  const handleClose = () => {
    setTitle("");
    setDescription("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New {getTypeLabel()}</DialogTitle>
          <DialogDescription>
            Add a new {getTypeLabel().toLowerCase()} that you can then select for your visa type.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Enter ${getTypeLabel().toLowerCase()} title`}
              required
              data-testid={`input-new-${type}-title`}
            />
          </div>
          
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`Enter ${getTypeLabel().toLowerCase()} description`}
              rows={3}
              data-testid={`input-new-${type}-description`}
            />
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              data-testid={`button-cancel-${type}`}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !title.trim()}
              data-testid={`button-create-${type}`}
            >
              Create {getTypeLabel()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function VisaTypes() {
  const [, params] = useRoute("/countries/:countryId/visa-types");
  const [location, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVisaType, setEditingVisaType] = useState<VisaType | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [newItemDialogs, setNewItemDialogs] = useState({
    process: false,
    overview: false,
    note: false,
    document: false,
  });
  const { toast } = useToast();
  
  const countryId = params?.countryId;
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const countryName = urlParams.get('country') || 'Unknown Country';

  console.log("VisaTypes component rendered", { countryId, countryName, isDialogOpen });

  // Check if we have authentication token
  const token = localStorage.getItem('visa_admin_token');
  if (!token) {
    console.warn('No authentication token found');
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-600">Authentication required. Please log in to access visa types.</p>
          <Button onClick={() => setLocation("/login")} className="mt-4">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  const { data: visaTypes = [], isLoading, error } = useQuery<VisaType[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "countries", countryId, "visa-types"],
    enabled: !!countryId && !!token,
    retry: (failureCount, error) => {
      console.log('Query error:', error);
      // Don't retry if it's an auth error
      if (error?.message?.includes('401') || error?.message?.includes('403')) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Fetch attribute data for dropdowns
  const { data: processes = [] } = useQuery<AttributeItem[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-process"],
    enabled: !!token,
  });

  const { data: overviews = [] } = useQuery<AttributeItem[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-overview"],
    enabled: !!token,
  });

  const { data: notes = [] } = useQuery<AttributeItem[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "notes"],
    enabled: !!token,
  });

  const { data: documents = [] } = useQuery<AttributeItem[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "required-documents"],
    enabled: !!token,
  });

  const form = useForm<VisaTypeFormData>({
    resolver: zodResolver(visaTypeFormSchema),
    defaultValues: {
      name: "",
      headings: "",
      process_ids: [],
      overview_ids: [],
      note_ids: [],
      required_document_ids: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const token = localStorage.getItem('visa_admin_token');
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      console.log('Creating visa type for country:', countryId);
      console.log('Form data entries:', Array.from(formData.entries()));
      
      const response = await fetch(`https://spring.rexhad.co/api/admin/countries/${countryId}/visa-types/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`${response.status}: ${response.statusText} - ${errorText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries", countryId, "visa-types"] });
      setIsDialogOpen(false);
      form.reset();
      setSelectedFile(null);
      setImagePreview(null);
      toast({ title: "Success", description: "Visa type created successfully" });
    },
    onError: (error) => {
      console.error('Create mutation error:', error);
      toast({ title: "Error", description: `Failed to create visa type: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: number; formData: FormData }) => {
      const token = localStorage.getItem('visa_admin_token');
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      console.log('Updating visa type:', id, 'for country:', countryId);
      console.log('Form data entries:', Array.from(formData.entries()));
      
      const response = await fetch(`https://spring.rexhad.co/api/admin/countries/${countryId}/visa-types/${id}/`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`${response.status}: ${response.statusText} - ${errorText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries", countryId, "visa-types"] });
      setIsDialogOpen(false);
      setEditingVisaType(null);
      form.reset();
      setSelectedFile(null);
      setImagePreview(null);
      toast({ title: "Success", description: "Visa type updated successfully" });
    },
    onError: (error) => {
      console.error('Update mutation error:', error);
      toast({ title: "Error", description: `Failed to update visa type: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/countries/${countryId}/visa-types/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries", countryId, "visa-types"] });
      toast({ title: "Success", description: "Visa type deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete visa type: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: VisaTypeFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Selected file:", selectedFile);
    console.log("Editing visa type:", editingVisaType);
    
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("headings", data.headings);
    formData.append("process_ids", data.process_ids?.join(",") || "");
    formData.append("overview_ids", data.overview_ids?.join(",") || "");
    formData.append("note_ids", data.note_ids?.join(",") || "");
    formData.append("required_document_ids", data.required_document_ids?.join(",") || "");
    
    if (selectedFile) {
      formData.append("image", selectedFile);
    }

    if (editingVisaType) {
      updateMutation.mutate({ id: editingVisaType.id, formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (visaType: VisaType) => {
    setEditingVisaType(visaType);
    form.setValue("name", visaType.name);
    form.setValue("headings", visaType.headings);
    form.setValue("process_ids", visaType.process_ids ? visaType.process_ids.split(",").map(id => id.trim()) : []);
    form.setValue("overview_ids", visaType.overview_ids ? visaType.overview_ids.split(",").map(id => id.trim()) : []);
    form.setValue("note_ids", visaType.note_ids ? visaType.note_ids.split(",").map(id => id.trim()) : []);
    form.setValue("required_document_ids", visaType.required_document_ids ? visaType.required_document_ids.split(",").map(id => id.trim()) : []);
    if (visaType.image) {
      setImagePreview(visaType.image);
    }
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this visa type?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingVisaType(null);
    setSelectedFile(null);
    setImagePreview(null);
    form.reset();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (!countryId) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-600">Invalid country ID</p>
          <Button onClick={() => setLocation("/countries")} className="mt-4">
            Back to Countries
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/countries")}
            data-testid="button-back-to-countries"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Countries
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6" />
              Visa Types for {countryName}
            </h1>
            <p className="text-slate-600">Manage visa types available for this country</p>
          </div>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          console.log("Dialog open state changed:", open);
          if (!open) {
            handleDialogClose();
          } else {
            setIsDialogOpen(true);
          }
        }}>
          <DialogTrigger asChild>
            <Button 
              data-testid="button-add-visa-type"
              onClick={() => {
                console.log("Add visa type button clicked");
                setIsDialogOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Visa Type
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingVisaType ? "Edit Visa Type" : "Add New Visa Type"}</DialogTitle>
              <DialogDescription>
                {editingVisaType ? "Update the visa type details" : `Create a new visa type for ${countryName}`}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Visa Type Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Tourist Visa"
                            {...field}
                            data-testid="input-visa-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="headings"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Headings</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Tourism, Leisure"
                            {...field}
                            data-testid="input-headings"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Multi-select dropdowns for attributes */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="process_ids"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center justify-between">
                          Visa Processes
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setNewItemDialogs(prev => ({ ...prev, process: true }))}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add New
                          </Button>
                        </FormLabel>
                        <div className="space-y-2">
                          <Select
                            onValueChange={(value) => {
                              const currentIds = field.value || [];
                              if (!currentIds.includes(value)) {
                                field.onChange([...currentIds, value]);
                              }
                            }}
                          >
                            <SelectTrigger data-testid="select-process">
                              <SelectValue placeholder="Select visa processes..." />
                            </SelectTrigger>
                            <SelectContent>
                              {processes.map((process) => (
                                <SelectItem key={process.id} value={process.id.toString()}>
                                  {process.points || process.title || `Process ${process.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {/* Selected items display */}
                          <div className="flex flex-wrap gap-1">
                            {field.value?.map((id) => {
                              const process = processes.find(p => p.id.toString() === id);
                              return process ? (
                                <Badge key={id} variant="secondary" className="text-xs">
                                  {process.points || process.title || `Process ${process.id}`}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      field.onChange((field.value || []).filter(existingId => existingId !== id));
                                    }}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    ×
                                  </button>
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="overview_ids"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center justify-between">
                          Visa Overviews
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setNewItemDialogs(prev => ({ ...prev, overview: true }))}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add New
                          </Button>
                        </FormLabel>
                        <div className="space-y-2">
                          <Select
                            onValueChange={(value) => {
                              const currentIds = field.value || [];
                              if (!currentIds.includes(value)) {
                                field.onChange([...currentIds, value]);
                              }
                            }}
                          >
                            <SelectTrigger data-testid="select-overview">
                              <SelectValue placeholder="Select visa overviews..." />
                            </SelectTrigger>
                            <SelectContent>
                              {overviews.map((overview) => (
                                <SelectItem key={overview.id} value={overview.id.toString()}>
                                  {overview.overview || overview.title || `Overview ${overview.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {/* Selected items display */}
                          <div className="flex flex-wrap gap-1">
                            {field.value?.map((id) => {
                              const overview = overviews.find(o => o.id.toString() === id);
                              return overview ? (
                                <Badge key={id} variant="secondary" className="text-xs">
                                  {overview.overview || overview.title || `Overview ${overview.id}`}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      field.onChange((field.value || []).filter(existingId => existingId !== id));
                                    }}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    ×
                                  </button>
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="note_ids"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center justify-between">
                          Notes
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setNewItemDialogs(prev => ({ ...prev, note: true }))}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add New
                          </Button>
                        </FormLabel>
                        <div className="space-y-2">
                          <Select
                            onValueChange={(value) => {
                              const currentIds = field.value || [];
                              if (!currentIds.includes(value)) {
                                field.onChange([...currentIds, value]);
                              }
                            }}
                          >
                            <SelectTrigger data-testid="select-note">
                              <SelectValue placeholder="Select notes..." />
                            </SelectTrigger>
                            <SelectContent>
                              {notes.map((note) => (
                                <SelectItem key={note.id} value={note.id.toString()}>
                                  {note.notes || note.title || `Note ${note.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {/* Selected items display */}
                          <div className="flex flex-wrap gap-1">
                            {field.value?.map((id) => {
                              const note = notes.find(n => n.id.toString() === id);
                              return note ? (
                                <Badge key={id} variant="secondary" className="text-xs">
                                  {note.notes || note.title || `Note ${note.id}`}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      field.onChange((field.value || []).filter(existingId => existingId !== id));
                                    }}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    ×
                                  </button>
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="required_document_ids"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center justify-between">
                          Required Documents
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setNewItemDialogs(prev => ({ ...prev, document: true }))}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add New
                          </Button>
                        </FormLabel>
                        <div className="space-y-2">
                          <Select
                            onValueChange={(value) => {
                              const currentIds = field.value || [];
                              if (!currentIds.includes(value)) {
                                field.onChange([...currentIds, value]);
                              }
                            }}
                          >
                            <SelectTrigger data-testid="select-document">
                              <SelectValue placeholder="Select required documents..." />
                            </SelectTrigger>
                            <SelectContent>
                              {documents.map((document) => (
                                <SelectItem key={document.id} value={document.id.toString()}>
                                  {document.document_name || document.title || `Document ${document.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {/* Selected items display */}
                          <div className="flex flex-wrap gap-1">
                            {field.value?.map((id) => {
                              const document = documents.find(d => d.id.toString() === id);
                              return document ? (
                                <Badge key={id} variant="secondary" className="text-xs">
                                  {document.document_name || document.title || `Document ${document.id}`}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      field.onChange((field.value || []).filter(existingId => existingId !== id));
                                    }}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    ×
                                  </button>
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Visa Type Image (Optional)</label>
                  <div className="flex items-center space-x-4">
                    <Input
                      type="file"
                      onChange={handleFileChange}
                      accept="image/*"
                      data-testid="input-visa-image"
                    />
                    <Upload className="w-4 h-4 text-slate-400" />
                  </div>
                  {imagePreview && (
                    <div className="mt-2">
                      <img 
                        src={imagePreview} 
                        alt="Preview" 
                        className="w-16 h-12 object-cover rounded border"
                      />
                    </div>
                  )}
                  {selectedFile && (
                    <p className="text-sm text-slate-600">Selected: {selectedFile.name}</p>
                  )}
                </div>
                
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
                    data-testid="button-save-visa-type"
                  >
                    {editingVisaType ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Mini dialogs for creating new attribute items */}
        {Object.entries(newItemDialogs).map(([type, isOpen]) => (
          <CreateAttributeDialog
            key={type}
            type={type as keyof typeof newItemDialogs}
            isOpen={isOpen}
            onClose={() => setNewItemDialogs(prev => ({ ...prev, [type]: false }))}
            onCreated={() => {
              // Invalidate queries to refresh the dropdown data
              queryClient.invalidateQueries({ 
                queryKey: ["https://spring.rexhad.co", "api", "admin", 
                  type === 'process' ? 'visa-process' : 
                  type === 'overview' ? 'visa-overview' : 
                  type === 'note' ? 'notes' : 'required-documents'
                ] 
              });
            }}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Visa Types for {countryName}</CardTitle>
          <CardDescription>Manage all visa types available for this country</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Loading visa types...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-red-300" />
              <p>Failed to load visa types</p>
              <p className="text-sm">Error: {error.message}</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          ) : visaTypes.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>No visa types found for this country.</p>
              <p className="text-sm">Create the first visa type to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Headings</TableHead>
                  <TableHead>Process IDs</TableHead>
                  <TableHead>Overview IDs</TableHead>
                  <TableHead>Note IDs</TableHead>
                  <TableHead>Document IDs</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visaTypes.map((visaType) => (
                  <TableRow key={visaType.id} data-testid={`row-visa-type-${visaType.id}`}>
                    <TableCell>
                      {visaType.image ? (
                        <img 
                          src={visaType.image} 
                          alt={`${visaType.name} image`}
                          className="w-8 h-6 object-cover rounded border"
                        />
                      ) : (
                        <div className="w-8 h-6 bg-slate-200 rounded border flex items-center justify-center">
                          <FileText className="w-3 h-3 text-slate-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{visaType.name}</TableCell>
                    <TableCell>{visaType.headings}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {visaType.process_ids || "None"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {visaType.overview_ids || "None"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {visaType.note_ids || "None"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {visaType.required_document_ids || "None"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(visaType.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(visaType)}
                          data-testid={`button-edit-${visaType.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(visaType.id)}
                          data-testid={`button-delete-${visaType.id}`}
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