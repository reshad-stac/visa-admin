import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Edit, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VisaOverview {
  id: number;
  points: string;
  overview: string;
}

const visaOverviewFormSchema = z.object({
  points: z.string().min(1, "Points are required"),
  overview: z.string().min(1, "Overview is required"),
});

type VisaOverviewFormData = z.infer<typeof visaOverviewFormSchema>;

export default function VisaOverview() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOverview, setEditingOverview] = useState<VisaOverview | null>(null);
  const { toast } = useToast();

  const { data: overviews = [], isLoading } = useQuery<VisaOverview[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-overview"],
  });

  const form = useForm<VisaOverviewFormData>({
    resolver: zodResolver(visaOverviewFormSchema),
    defaultValues: {
      points: "",
      overview: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: VisaOverviewFormData) => {
      return await apiRequest("POST", "https://spring.rexhad.co/api/admin/visa-overview/", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-overview"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Success", description: "Visa overview created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create visa overview: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: VisaOverviewFormData }) => {
      return await apiRequest("PUT", `https://spring.rexhad.co/api/admin/visa-overview/${id}/`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-overview"] });
      setIsDialogOpen(false);
      setEditingOverview(null);
      form.reset();
      toast({ title: "Success", description: "Visa overview updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to update visa overview: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/visa-overview/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-overview"] });
      toast({ title: "Success", description: "Visa overview deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete visa overview: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: VisaOverviewFormData) => {
    if (editingOverview) {
      updateMutation.mutate({ id: editingOverview.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (overview: VisaOverview) => {
    setEditingOverview(overview);
    form.setValue("points", overview.points);
    form.setValue("overview", overview.overview);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this visa overview?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingOverview(null);
    form.reset();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Visa Overview Management</h1>
          <p className="text-slate-600">Manage visa overviews and key information</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-overview">
              <Plus className="w-4 h-4 mr-2" />
              Add Overview
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingOverview ? "Edit Visa Overview" : "Add New Visa Overview"}</DialogTitle>
              <DialogDescription>
                {editingOverview ? "Update the visa overview details" : "Create a new visa overview"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Points</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter key points..."
                          {...field}
                          data-testid="input-points"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="overview"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Overview</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter detailed overview..."
                          rows={4}
                          {...field}
                          data-testid="textarea-overview"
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
                    data-testid="button-save-overview"
                  >
                    {editingOverview ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Visa Overviews</CardTitle>
          <CardDescription>View and manage all visa overviews</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading visa overviews...</div>
          ) : overviews.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No visa overviews found. Create your first overview to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Overview</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overviews.map((overview) => (
                  <TableRow key={overview.id} data-testid={`row-overview-${overview.id}`}>
                    <TableCell className="font-medium">{overview.id}</TableCell>
                    <TableCell className="max-w-xs">
                      <div className="truncate">{overview.points}</div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="truncate">{overview.overview}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(overview)}
                          data-testid={`button-edit-${overview.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(overview.id)}
                          data-testid={`button-delete-${overview.id}`}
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