import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface Note {
  id: number;
  notes: string;
}

const noteFormSchema = z.object({
  notes: z.string().min(1, "Notes are required"),
});

type NoteFormData = z.infer<typeof noteFormSchema>;

export default function Notes() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const { toast } = useToast();

  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey: ["https://spring.rexhad.co", "api", "admin", "notes"],
  });

  const form = useForm<NoteFormData>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: {
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: NoteFormData) => {
      return await apiRequest("POST", "https://spring.rexhad.co/api/admin/notes/", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "notes"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Success", description: "Note created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create note: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: NoteFormData }) => {
      return await apiRequest("PUT", `https://spring.rexhad.co/api/admin/notes/${id}/`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "notes"] });
      setIsDialogOpen(false);
      setEditingNote(null);
      form.reset();
      toast({ title: "Success", description: "Note updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to update note: ${error.message}`, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `https://spring.rexhad.co/api/admin/notes/${id}/`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["https://spring.rexhad.co", "api", "admin", "notes"] });
      toast({ title: "Success", description: "Note deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to delete note: ${error.message}`, variant: "destructive" });
    },
  });

  const onSubmit = (data: NoteFormData) => {
    if (editingNote) {
      updateMutation.mutate({ id: editingNote.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    form.setValue("notes", note.notes);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this note?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingNote(null);
    form.reset();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notes Management</h1>
          <p className="text-slate-600">Manage administrative notes and reminders</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-note">
              <Plus className="w-4 h-4 mr-2" />
              Add Note
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingNote ? "Edit Note" : "Add New Note"}</DialogTitle>
              <DialogDescription>
                {editingNote ? "Update the note details" : "Create a new administrative note"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter your notes..."
                          {...field}
                          data-testid="textarea-notes"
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
                    data-testid="button-save-note"
                  >
                    {editingNote ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Notes</CardTitle>
          <CardDescription>View and manage all administrative notes</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading notes...</div>
          ) : notes.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No notes found. Create your first note to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notes.map((note) => (
                  <TableRow key={note.id} data-testid={`row-note-${note.id}`}>
                    <TableCell className="font-medium">{note.id}</TableCell>
                    <TableCell className="max-w-md">
                      <div className="truncate">{note.notes}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(note)}
                          data-testid={`button-edit-${note.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(note.id)}
                          data-testid={`button-delete-${note.id}`}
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