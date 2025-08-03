import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FolderOpen } from "lucide-react";

export default function Documents() {
  return (
    <>
      <Header 
        title="Documents" 
        subtitle="Manage application documents and file uploads"
      />

      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FolderOpen className="w-5 h-5 mr-2" />
              Document Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <FolderOpen className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Document Management Coming Soon
              </h3>
              <p className="text-slate-500 max-w-md mx-auto">
                This feature will allow you to manage and organize application documents, 
                track file uploads, and maintain document security.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
