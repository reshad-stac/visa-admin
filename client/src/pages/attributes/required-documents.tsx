import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Edit, Plus, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RequiredDocument {
  id: number;
  document_name: string;
  description: string;
  document_file: string | null;
  created_at: string;
  updated_at: string;
}

const requiredDocumentFormSchema = z.object({
  document_name: z.string().min(1, "Document name is required"),
  description: z.string().optional(),
});

type RequiredDocumentFormData = z.infer<typeof requiredDocumentFormSchema>;

export default function RequiredDocuments() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<RequiredDocument | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const { data: documents = [], isLoading } = useQuery<RequiredDocument[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "required-documents"],
  });

  const form = useForm<RequiredDocumentFormData>({
    resolver: zodResolver(requiredDocumentFormSchema),
    defaultValues: {
      document_name: "",
      description: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("https://spring.rexhad.co/api/admin/required-documents/", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "required-documents"] });
      setIsDialogOpen(false);
      form.reset();
      setSelectedFile(null);
      toast({ title: "Success", description: "Required document created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create document: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: number; formData: FormData }) => {
      const response = await fetch(`https://spring.rexhad.co/api/admin/required-documents/${id}/`, {
        method: "PUT",
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "required-documents"] });
      setIsDialogOpen(false);
      setEditingDocument(null);
      form.reset();
      setSelectedFile(null);
      toast({ title: "Success", description: "Required document updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to update document: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/required-documents/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "required-documents"] });
      toast({ title: "Success", description: "Required document deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete document: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: RequiredDocumentFormData) => {
    const formData = new FormData();
    formData.append("document_name", data.document_name);
    if (data.description) {
      formData.append("description", data.description);
    }
    if (selectedFile) {
      formData.append("document_file", selectedFile);
    }

    if (editingDocument) {
      updateMutation.mutate({ id: editingDocument.id, formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (document: RequiredDocument) => {
    setEditingDocument(document);
    form.setValue("document_name", document.document_name);
    form.setValue("description", document.description || "");
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this required document?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingDocument(null);
    setSelectedFile(null);
    form.reset();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSelectedFile(file || null);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Required Documents Management</h1>
          <p className="text-slate-600">Manage required documents for visa applications</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-document">
              <Plus className="w-4 h-4 mr-2" />
              Add Document
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingDocument ? "Edit Required Document" : "Add New Required Document"}</DialogTitle>
              <DialogDescription>
                {editingDocument ? "Update the required document details" : "Create a new required document"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="document_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Document Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter document name..."
                          {...field}
                          data-testid="input-document-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter document description..."
                          rows={3}
                          {...field}
                          data-testid="textarea-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Document File (Optional)</label>
                  <div className="flex items-center space-x-2">
                    <Input
                      type="file"
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      data-testid="input-document-file"
                    />
                    <Upload className="w-4 h-4 text-slate-400" />
                  </div>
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
                    data-testid="button-save-document"
                  >
                    {editingDocument ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Required Documents</CardTitle>
          <CardDescription>View and manage all required documents</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading required documents...</div>
          ) : documents.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No required documents found. Create your first document to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Document Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((document) => (
                  <TableRow key={document.id} data-testid={`row-document-${document.id}`}>
                    <TableCell className="font-medium">{document.id}</TableCell>
                    <TableCell className="font-medium">{document.document_name}</TableCell>
                    <TableCell className="max-w-xs">
                      <div className="truncate">{document.description || "No description"}</div>
                    </TableCell>
                    <TableCell>
                      {document.document_file ? (
                        <span className="text-green-600 text-sm">File attached</span>
                      ) : (
                        <span className="text-slate-400 text-sm">No file</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(document.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(document)}
                          data-testid={`button-edit-${document.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(document.id)}
                          data-testid={`button-delete-${document.id}`}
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