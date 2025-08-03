import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { Client } from "@shared/schema";
import ClientTable from "@/components/clients/client-table";
import ClientForm from "@/components/clients/client-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, Search, Download } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Clients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const { toast } = useToast();

  const { data: clients, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/clients"] });
      toast({
        title: "Client Deleted",
        description: "Client has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete client.",
        variant: "destructive",
      });
    },
  });

  const filteredClients = clients?.filter((client) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      `${client.firstName} ${client.lastName}`.toLowerCase().includes(searchLower) ||
      client.email.toLowerCase().includes(searchLower) ||
      client.phone?.toLowerCase().includes(searchLower) ||
      client.nationality?.toLowerCase().includes(searchLower)
    );
  });

  const handleExport = () => {
    if (!filteredClients) return;
    
    const csvContent = [
      ['Name', 'Email', 'Phone', 'Nationality', 'Date of Birth', 'Created Date'].join(','),
      ...filteredClients.map(client => [
        `"${client.firstName} ${client.lastName}"`,
        client.email,
        client.phone || '',
        client.nationality || '',
        client.dateOfBirth || '',
        new Date(client.createdAt!).toLocaleDateString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clients.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingClient(null);
  };

  return (
    <>
      <Header 
        title="Clients" 
        subtitle="Manage client information and track their visa applications"
      >
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Input
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64 pl-10"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>

          <Button onClick={handleExport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>

          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Client
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingClient ? "Edit Client" : "Create New Client"}
                </DialogTitle>
              </DialogHeader>
              <ClientForm 
                client={editingClient}
                onSuccess={handleFormClose}
              />
            </DialogContent>
          </Dialog>
        </div>
      </Header>

      <div className="p-6">
        <ClientTable
          clients={filteredClients || []}
          isLoading={isLoading}
          onEdit={handleEdit}
          onDelete={(id) => deleteClientMutation.mutate(id)}
          isDeleting={deleteClientMutation.isPending}
        />
      </div>
    </>
  );
}
