import { useGetAdminUsers, useUpdateAdminUser, useAdjustUserBalance, getGetAdminUsersQueryKey } from "@workspace/api-client-react";
import { AdminLayout } from "./layout";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function AdminUsers() {
  const { data: users, isLoading } = useGetAdminUsers();
  const updateRole = useUpdateAdminUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleToggleRole = (userId: number, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    updateRole.mutate({ userId, data: { role: newRole as 'admin'|'user' } }, {
      onSuccess: () => {
        toast({ title: "تم تحديث الصلاحية بنجاح" });
        queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">إدارة المستخدمين</h1>
        <p className="text-muted-foreground">صلاحيات وأرصدة المستخدمين</p>
      </div>

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow className="border-white/10">
              <TableHead className="text-right">المستخدم</TableHead>
              <TableHead className="text-right">البريد الإلكتروني</TableHead>
              <TableHead className="text-right">تاريخ التسجيل</TableHead>
              <TableHead className="text-right">الرصيد</TableHead>
              <TableHead className="text-right">الصلاحية</TableHead>
              <TableHead className="text-right">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
            ) : users?.map(user => (
              <TableRow key={user.id} className="border-white/5">
                <TableCell className="font-bold">{user.username}</TableCell>
                <TableCell dir="ltr" className="text-right">{user.email}</TableCell>
                <TableCell dir="ltr" className="text-right">{format(new Date(user.createdAt), "dd MMM yyyy")}</TableCell>
                <TableCell className="font-mono font-bold text-primary" dir="ltr">{user.walletBalance || "0.00"} EGP</TableCell>
                <TableCell>
                  <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className={user.role === 'admin' ? 'bg-primary text-primary-foreground' : ''}>
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => handleToggleRole(user.id, user.role)} disabled={updateRole.isPending}>
                    تغيير الصلاحية
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminLayout>
  );
}
