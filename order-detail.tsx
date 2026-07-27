import { useParams, Link } from "wouter";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge } from "./orders";
import { ChevronRight, Copy, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function OrderDetail() {
  const { orderId } = useParams();
  const { toast } = useToast();
  
  const { data: order, isLoading } = useGetOrder(Number(orderId), {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(Number(orderId)) }
  });

  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center">الطلب غير موجود</div>;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ description: "تم النسخ" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <Link href="/orders">
        <Button variant="ghost" className="mb-6 text-muted-foreground hover:text-white -ml-2">
          <ChevronRight className="w-4 h-4 ml-1" />
          عودة للطلبات
        </Button>
      </Link>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">طلب #{order.id}</h1>
          <p className="text-muted-foreground" dir="ltr">{format(new Date(order.createdAt), "dd MMMM yyyy, HH:mm")}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-white/10 bg-card md:col-span-2">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle>تفاصيل الطلب</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-white/5">
              <div className="flex justify-between p-4">
                <span className="text-muted-foreground">اللعبة</span>
                <span className="font-bold">{order.gameName}</span>
              </div>
              <div className="flex justify-between p-4">
                <span className="text-muted-foreground">{order.productName ? "المنتج" : "الباقة"}</span>
                <span className="font-bold">{order.productName || order.packageName}</span>
              </div>
              <div className="flex justify-between p-4">
                <span className="text-muted-foreground">المعرف (ID)</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{order.playerId}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={() => copyToClipboard(order.playerId)}>
                    {copied ? <CheckCircle2 className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
              </div>
              {order.serverId && (
                <div className="flex justify-between p-4">
                  <span className="text-muted-foreground">السيرفر</span>
                  <span className="font-mono">{order.serverId}</span>
                </div>
              )}
              {order.playerName && (
                <div className="flex justify-between p-4">
                  <span className="text-muted-foreground">اسم اللاعب</span>
                  <span className="font-bold">{order.playerName}</span>
                </div>
              )}
              {order.productData && Object.entries(order.productData).map(([key, value]) => (
                <div className="flex justify-between gap-4 p-4" key={key} data-testid={`text-order-product-data-${key}`}>
                  <span className="text-muted-foreground">{key}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-card md:col-span-2">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle>تفاصيل الدفع</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-white/5">
              <div className="flex justify-between p-4">
                <span className="text-muted-foreground">المبلغ الإجمالي</span>
                <span className="font-mono font-bold text-primary text-xl" dir="ltr">{order.totalPrice} {order.currency}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {order.notes && (
          <Card className="border-warning/20 bg-warning/5 md:col-span-2">
            <CardContent className="p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-warning shrink-0" />
              <div>
                <h4 className="font-bold text-warning mb-1">ملاحظات الإدارة</h4>
                <p className="text-sm text-warning/80">{order.notes}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
