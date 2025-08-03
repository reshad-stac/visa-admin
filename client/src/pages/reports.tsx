import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export default function Reports() {
  return (
    <>
      <Header 
        title="Reports" 
        subtitle="Generate and view application reports and analytics"
      />

      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Reports & Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Advanced Reports Coming Soon
              </h3>
              <p className="text-slate-500 max-w-md mx-auto">
                This feature will provide detailed analytics, custom reports, 
                and insights into your visa application processing performance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
