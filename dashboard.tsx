import { useGetAdminStats } from "@workspace/api-client-react";
import { AdminLayout } from "./layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ShoppingCart, Wallet, CreditCard, CheckCircle2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { OrderStatusBadge } from "../orders";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats();

  if (isLoading) return <AdminLayout><div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin" /></div></AdminLayout>;
  if (!stats) return <AdminLayout>حدث خطأ في تحميل الإحصائيات</AdminLayout>;

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">لوحة التحكم</h1>
        <p className="text-muted-foreground">نظرة عامة على أداء المنصة</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <Card className="bg-card border-white/10">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center text-primary">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">المستخدمين</p>
              <h3 className="text-2xl font-bold font-mono" dir="ltr">{stats.totalUsers}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-white/10">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-success/20 rounded-full flex items-center justify-center text-success">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">الطلبات</p>
              <h3 className="text-2xl font-bold font-mono" dir="ltr">{stats.totalOrders}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-white/10">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-warning/20 rounded-full flex items-center justify-center text-warning">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">الإيداعات المعلقة</p>
              <h3 className="text-2xl font-bold font-mono text-warning" dir="ltr">{stats.pendingDeposits}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-white/10">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center text-accent">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">المبيعات المكتملة</p>
              <h3 className="text-2xl font-bold font-mono" dir="ltr">{stats.completedOrders}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-white/10">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-success/20 rounded-full flex items-center justify-center text-success">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">إجمالي الإيداعات</p>
              <h3 className="text-2xl font-bold font-mono" dir="ltr">{stats.totalDeposits}</h3>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card className="mb-8 border-primary/20 bg-primary/[0.04]">
        <CardHeader><CardTitle>المبيعات حسب العملة</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-card p-4"><p className="text-sm text-muted-foreground">الدولار الأمريكي</p><p className="mt-1 font-mono text-2xl font-bold text-primary" dir="ltr">{stats.salesUsd} USD</p></div>
          <div className="rounded-lg bg-card p-4"><p className="text-sm text-muted-foreground">الليرة السورية</p><p className="mt-1 font-mono text-2xl font-bold text-primary" dir="ltr">{stats.salesSyp} SYP</p></div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card className="bg-card border-white/10">
          <CardHeader>
            <CardTitle>أحدث الطلبات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-white/5">
              {stats.recentOrders.map(order => (
                <div key={order.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium">طلب #{order.id} - {order.gameName}</p>
                    <p className="text-xs text-muted-foreground" dir="ltr">{format(new Date(order.createdAt), "dd MMM, HH:mm")}</p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
              ))}
              {stats.recentOrders.length === 0 && <p className="text-center text-muted-foreground py-4">لا توجد طلبات</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-white/10">
          <CardHeader>
            <CardTitle>أحدث الإيداعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-white/5">
              {stats.recentDeposits.map(dep => (
                <div key={dep.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{dep.username} - {dep.paymentMethod}</p>
                    <p className="text-xs text-muted-foreground" dir="ltr">{format(new Date(dep.createdAt), "dd MMM, HH:mm")}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold" dir="ltr">{dep.amount} {dep.currency}</p>
                    <p className="text-xs text-muted-foreground">{dep.status === 'pending' ? 'قيد المراجعة' : dep.status === 'approved' ? 'موافق عليه' : 'مرفوض'}</p>
                  </div>
                </div>
              ))}
              {stats.recentDeposits.length === 0 && <p className="text-center text-muted-foreground py-4">لا توجد إيداعات</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
