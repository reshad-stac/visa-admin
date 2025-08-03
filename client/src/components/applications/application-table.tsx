import { useState } from "react";
import { ApplicationWithClient } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Eye, Edit, Trash2 } from "lucide-react";

interface ApplicationTableProps {
  applications: ApplicationWithClient[];
  isLoading: boolean;
  onStatusUpdate: (id: string, status: string, notes?: string) => void;
  onDelete: (id: string) => void;
  isUpdating?: boolean;
  isDeleting?: boolean;
}

export default function ApplicationTable({
  applications,
  isLoading,
  onStatusUpdate,
  onDelete,
  isUpdating,
  isDeleting,
}: ApplicationTableProps) {
  const [selectedApp, setSelectedApp] = useState<ApplicationWithClient | null>(null);
  const [statusNotes, setStatusNotes] = useState("");
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: "bg-amber-100 text-amber-800",
      under_review: "bg-blue-100 text-blue-800", 
      approved: "bg-emerald-100 text-emerald-800",
      rejected: "bg-red-100 text-red-800",
    };
    return variants[status as keyof typeof variants] || "bg-gray-100 text-gray-800";
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString();
  };

  const handleStatusUpdate = (status: string) => {
    if (selectedApp) {
      onStatusUpdate(selectedApp.id, status, statusNotes);
      setIsStatusDialogOpen(false);
      setStatusNotes("");
      setSelectedApp(null);
    }
  };

  const openStatusDialog = (app: ApplicationWithClient) => {
    setSelectedApp(app);
    setStatusNotes(app.notes || "");
    setIsStatusDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Applications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Application Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Visa Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                      No applications found
                    </TableCell>
                  </TableRow>
                ) : (
                  applications.map((application) => (
                    <TableRow key={application.id} className="hover:bg-slate-50">
                      <TableCell>
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mr-3">
                            <span className="text-sm font-semibold text-primary-700">
                              {getInitials(application.client.firstName, application.client.lastName)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {application.client.firstName} {application.client.lastName}
                            </p>
                            <p className="text-sm text-slate-500">{application.client.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-slate-900">
                          {application.visaType} - {application.country}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(application.status)}>
                          {application.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {formatDate(application.submittedAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => openStatusDialog(application)}
                            disabled={isUpdating}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => onDelete(application.id)}
                            disabled={isDeleting}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Status Update Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Application Status</DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4">
              <div>
                <p className="font-medium">
                  {selectedApp.client.firstName} {selectedApp.client.lastName}
                </p>
                <p className="text-sm text-slate-500">
                  {selectedApp.visaType} - {selectedApp.country}
                </p>
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder="Add notes about the status change..."
                  className="mt-1"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => handleStatusUpdate("pending")}
                  variant={selectedApp.status === "pending" ? "default" : "outline"}
                  size="sm"
                  disabled={isUpdating}
                >
                  Pending
                </Button>
                <Button
                  onClick={() => handleStatusUpdate("under_review")}
                  variant={selectedApp.status === "under_review" ? "default" : "outline"}
                  size="sm"
                  disabled={isUpdating}
                >
                  Under Review
                </Button>
                <Button
                  onClick={() => handleStatusUpdate("approved")}
                  variant={selectedApp.status === "approved" ? "default" : "outline"}
                  size="sm"
                  disabled={isUpdating}
                >
                  Approved
                </Button>
                <Button
                  onClick={() => handleStatusUpdate("rejected")}
                  variant={selectedApp.status === "rejected" ? "default" : "outline"}
                  size="sm"
                  disabled={isUpdating}
                >
                  Rejected
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
