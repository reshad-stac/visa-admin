import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Trash2, Edit, Plus, Upload, Eye, Globe, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface Country {
  id: number;
  name: string;
  description: string;
  code: string;
  image: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

const countryFormSchema = z.object({
  name: z.string().min(1, "Country name is required"),
  description: z.string().min(1, "Description is required"),
  code: z.string().min(2, "Country code must be at least 2 characters").max(3, "Country code must be at most 3 characters"),
  active: z.boolean().optional().default(true),
});

type CountryFormData = z.infer<typeof countryFormSchema>;

export default function Countries() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: countries = [], isLoading } = useQuery<Country[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "countries"],
  });

  const form = useForm<CountryFormData>({
    resolver: zodResolver(countryFormSchema),
    defaultValues: {
      name: "",
      description: "",
      code: "",
      active: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("https://spring.rexhad.co/api/admin/countries/", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem('visa_admin_token')}`,
        },
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries"] });
      setIsDialogOpen(false);
      form.reset();
      setSelectedFile(null);
      setImagePreview(null);
      toast({ title: "Success", description: "Country created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create country: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: number; formData: FormData }) => {
      const response = await fetch(`https://spring.rexhad.co/api/admin/countries/${id}/`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem('visa_admin_token')}`,
        },
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries"] });
      setIsDialogOpen(false);
      setEditingCountry(null);
      form.reset();
      setSelectedFile(null);
      setImagePreview(null);
      toast({ title: "Success", description: "Country updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to update country: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/countries/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "countries"] });
      toast({ title: "Success", description: "Country deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete country: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: CountryFormData) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("description", data.description);
    formData.append("code", data.code.toUpperCase());
    formData.append("active", data.active ? "true" : "false");
    
    if (selectedFile) {
      formData.append("image", selectedFile);
    }

    if (editingCountry) {
      updateMutation.mutate({ id: editingCountry.id, formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (country: Country) => {
    setEditingCountry(country);
    form.setValue("name", country.name);
    form.setValue("description", country.description);
    form.setValue("code", country.code);
    form.setValue("active", country.active);
    if (country.image) {
      setImagePreview(country.image);
    }
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this country?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingCountry(null);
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

  const handleCreateVisa = (countryId: number, countryName: string) => {
    setLocation(`/countries/${countryId}/visa-types?country=${encodeURIComponent(countryName)}`);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-6 h-6" />
            Countries Management
          </h1>
          <p className="text-slate-600">Manage countries for visa applications</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-country">
              <Plus className="w-4 h-4 mr-2" />
              Add Country
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingCountry ? "Edit Country" : "Add New Country"}</DialogTitle>
              <DialogDescription>
                {editingCountry ? "Update the country details" : "Create a new country for visa applications"}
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
                        <FormLabel>Country Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Saudi Arabia"
                            {...field}
                            data-testid="input-country-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country Code</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., KSA"
                            maxLength={3}
                            {...field}
                            onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                            data-testid="input-country-code"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter country description..."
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
                  <label className="text-sm font-medium">Country Flag/Image (Optional)</label>
                  <div className="flex items-center space-x-4">
                    <Input
                      type="file"
                      onChange={handleFileChange}
                      accept="image/*"
                      data-testid="input-country-image"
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

                <FormField
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="w-4 h-4"
                          data-testid="checkbox-active"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Active</FormLabel>
                        <p className="text-xs text-slate-600">
                          Country is available for visa applications
                        </p>
                      </div>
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
                    data-testid="button-save-country"
                  >
                    {editingCountry ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Countries</CardTitle>
          <CardDescription>View and manage all countries available for visa applications</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Loading countries...</p>
            </div>
          ) : countries.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Globe className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>No countries found. Create your first country to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flag</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {countries.map((country) => (
                  <TableRow key={country.id} data-testid={`row-country-${country.id}`}>
                    <TableCell>
                      {country.image ? (
                        <img 
                          src={country.image} 
                          alt={`${country.name} flag`}
                          className="w-8 h-6 object-cover rounded border"
                        />
                      ) : (
                        <div className="w-8 h-6 bg-slate-200 rounded border flex items-center justify-center">
                          <Globe className="w-3 h-3 text-slate-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{country.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {country.code}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <div className="truncate" title={country.description}>
                        {country.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={country.active ? "default" : "secondary"}>
                        {country.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(country.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCreateVisa(country.id, country.name)}
                          data-testid={`button-create-visa-${country.id}`}
                          title="Create Visa Types"
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(country)}
                          data-testid={`button-edit-${country.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(country.id)}
                          data-testid={`button-delete-${country.id}`}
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