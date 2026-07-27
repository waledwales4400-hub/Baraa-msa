import { useGetOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle2, XCircle, RefreshCw, AlertCircle, ChevronLeft } from "lucide-react";
import { OrderStatus } from "@workspace/api-client-react";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20"><Clock className="w-3 h-3 ml-1"/> قيد المعالجة</Badge>;
    case 'processing':
      return <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20"><RefreshCw className="w-3 h-3 ml-1 animate-spin-slow"/> جاري التنفيذ</Badge>;
    case 'completed':
      return <Badge variant="outline" className="bg-success/10 text-success border-success/20"><CheckCircle2 className="w-3 h-3 ml-1"/> مكتمل</Badge>;
    case 'failed':
      return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="w-3 h-3 ml-1"/> فشل</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="w-3 h-3 ml-1"/> مرفوض</Badge>;
    case 'refunded':
      return <Badge variant="outline" className="bg-secondary text-muted-foreground border-white/10"><AlertCircle className="w-3 h-3 ml-1"/> مسترد</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
}

export default function OrdersPage() {
  const { data: orders, isLoading } = useGetOrders();

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">سجل الطلبات</h1>
        <p className="text-muted-foreground">تابع حالة طلبات الشحن الخاصة بك</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" /></div>
      ) : !orders || orders.length === 0 ? (
        <Card className="border-white/10 bg-card">
          <CardContent className="p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">لا توجد طلبات</h3>
            <p className="text-muted-foreground mb-6">لم تقم بإجراء أي طلبات شحن حتى الآن</p>
            <Link href="/#games">
              <Button>تصفح الألعاب</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className="border-white/10 bg-card hover:bg-card/80 hover:border-primary/30 transition-all cursor-pointer group">
                <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center border border-white/5 group-hover:border-primary/30 transition-colors">
                      <span className="font-bold text-lg text-primary">#{order.id}</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{order.gameName}</h4>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                       <span>{order.productName || order.packageName}</span>
                        <span>•</span>
                        <span dir="ltr">{format(new Date(order.createdAt), "dd MMM, HH:mm")}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-1/3">
                    <div className="text-right">
                       <div className="font-mono font-bold text-lg" dir="ltr">{order.totalPrice} {order.currency}</div>
                      <div className="mt-1"><OrderStatusBadge status={order.status} /></div>
                    </div>
                    <ChevronLeft className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import { Button } from "@/components/ui/button";