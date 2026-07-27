import { useGetMe, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Mail, Calendar, Shield, LogOut } from "lucide-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";

export default function ProfilePage() {
  const { data: user, isLoading } = useGetMe();
  const logout = useLogout();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  if (isLoading) return <div className="min-h-screen" />;
  if (!user) return null;

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">الملف الشخصي</h1>
        <p className="text-muted-foreground">معلومات حسابك وإعداداته</p>
      </div>

      <Card className="border-white/10 bg-card mb-6">
        <CardContent className="p-8">
          <div className="flex items-center gap-6 mb-8 pb-8 border-b border-white/5">
            <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center border border-primary/50 text-primary">
              <User className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{user.fullName || user.username}</h2>
              <div className="text-muted-foreground flex items-center gap-2 mt-1">
                <span dir="ltr">@{user.username}</span>
                {user.role === 'admin' && (
                  <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full border border-primary/30">Admin</span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Mail className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">البريد الإلكتروني</p>
                <p className="font-medium" dir="ltr">{user.email}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Calendar className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">تاريخ الانضمام</p>
                <p className="font-medium" dir="ltr">{format(new Date(user.createdAt), "dd MMMM yyyy")}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Shield className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">حالة الحساب</p>
                <p className="font-medium text-success">نشط</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button variant="destructive" className="w-full sm:w-auto" onClick={handleLogout}>
        <LogOut className="w-4 h-4 ml-2" />
        تسجيل خروج
      </Button>
    </div>
  );
}
