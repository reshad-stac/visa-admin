import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings as SettingsIcon } from "lucide-react";

export default function Settings() {
  return (
    <>
      <Header 
        title="Settings" 
        subtitle="Configure system preferences and user settings"
      />

      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <SettingsIcon className="w-5 h-5 mr-2" />
              System Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <SettingsIcon className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Settings Panel Coming Soon
              </h3>
              <p className="text-slate-500 max-w-md mx-auto">
                This feature will allow you to configure system settings, 
                manage user preferences, and customize the application behavior.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
