import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Edit, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VisaProcess {
  id: number;
  points: string;
}

const visaProcessFormSchema = z.object({
  points: z.string().min(1, "Process points are required"),
});

type VisaProcessFormData = z.infer<typeof visaProcessFormSchema>;

export default function VisaProcess() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProcess, setEditingProcess] = useState<VisaProcess | null>(null);
  const { toast } = useToast();

  const { data: processes = [], isLoading } = useQuery<VisaProcess[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-process"],
  });

  const form = useForm<VisaProcessFormData>({
    resolver: zodResolver(visaProcessFormSchema),
    defaultValues: {
      points: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: VisaProcessFormData) => {
      return await apiRequest("POST", "https://spring.rexhad.co/api/admin/visa-process/", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-process"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Success", description: "Visa process created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create visa process: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: VisaProcessFormData }) => {
      return await apiRequest("PUT", `https://spring.rexhad.co/api/admin/visa-process/${id}/`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-process"] });
      setIsDialogOpen(false);
      setEditingProcess(null);
      form.reset();
      toast({ title: "Success", description: "Visa process updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to update visa process: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/visa-process/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "visa-process"] });
      toast({ title: "Success", description: "Visa process deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete visa process: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: VisaProcessFormData) => {
    if (editingProcess) {
      updateMutation.mutate({ id: editingProcess.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (process: VisaProcess) => {
    setEditingProcess(process);
    form.setValue("points", process.points);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this visa process?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingProcess(null);
    form.reset();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Visa Process Management</h1>
          <p className="text-slate-600">Manage visa processing steps and procedures</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-process">
              <Plus className="w-4 h-4 mr-2" />
              Add Process
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingProcess ? "Edit Visa Process" : "Add New Visa Process"}</DialogTitle>
              <DialogDescription>
                {editingProcess ? "Update the visa process details" : "Create a new visa processing step"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Process Points</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter process steps or points..."
                          {...field}
                          data-testid="textarea-points"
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
                    data-testid="button-save-process"
                  >
                    {editingProcess ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Visa Processes</CardTitle>
          <CardDescription>View and manage all visa processing steps</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading visa processes...</div>
          ) : processes.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No visa processes found. Create your first process to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Process Points</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {processes.map((process) => (
                  <TableRow key={process.id} data-testid={`row-process-${process.id}`}>
                    <TableCell className="font-medium">{process.id}</TableCell>
                    <TableCell className="max-w-md">
                      <div className="truncate">{process.points}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(process)}
                          data-testid={`button-edit-${process.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(process.id)}
                          data-testid={`button-delete-${process.id}`}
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