import { useMemo, useState } from "react";
import { getGetAdminGamesQueryKey, getGetAdminOrdersQueryKey, useGetAdminGames, useGetAdminOrders, useUpdateOrderStatus } from "@workspace/api-client-react";
import type { GetAdminOrdersParams } from "@workspace/api-client-react";
import { AdminLayout } from "./layout";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { format } from "date-fns";
import { OrderStatusBadge } from "../orders";
import { OrderStatusUpdateStatus } from "@workspace/api-client-react";

export default function AdminOrders() {
  const [status, setStatus] = useState<GetAdminOrdersParams["status"]>();
  const [gameId, setGameId] = useState<string>("all");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [search, setSearch] = useState("");
  const filters = useMemo<GetAdminOrdersParams>(() => ({
    ...(status ? { status } : {}),
    ...(gameId !== "all" ? { gameId: Number(gameId) } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  }), [gameId, search, status]);
  const { data: orders, isLoading } = useGetAdminOrders(filters);
  const { data: games } = useGetAdminGames({ query: { queryKey: getGetAdminGamesQueryKey() } });
  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();

  const handleStatusChange = (orderId: number, nextStatus: OrderStatusUpdateStatus, currentNotes?: string | null) => {
    updateStatus.mutate({ orderId, data: { status: nextStatus, notes: notes[orderId] ?? currentNotes ?? undefined } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAdminOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">إدارة الطلبات</h1>
        <p className="text-muted-foreground">متابعة وتحديث حالة طلبات الشحن وإرسال ملاحظات للمستخدم</p>
      </div>

      <div className="mb-6 grid gap-3 rounded-xl border border-white/10 bg-card p-4 md:grid-cols-[220px_260px_1fr]">
        <Select value={status ?? "all"} onValueChange={(value) => setStatus(value === "all" ? undefined : value as GetAdminOrdersParams["status"])}>
          <SelectTrigger dir="rtl"><SelectValue placeholder="كل الحالات" /></SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="pending">قيد المعالجة</SelectItem>
            <SelectItem value="processing">جاري التنفيذ</SelectItem>
            <SelectItem value="completed">مكتمل</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
            <SelectItem value="failed">فشل</SelectItem>
            <SelectItem value="refunded">مسترد</SelectItem>
          </SelectContent>
        </Select>
        <Select value={gameId} onValueChange={setGameId}>
          <SelectTrigger dir="rtl"><SelectValue placeholder="كل الألعاب" /></SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="all">كل الألعاب</SelectItem>
            {games?.map((game) => <SelectItem key={game.id} value={String(game.id)}>{game.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 md:col-span-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث برقم الطلب أو معرف اللاعب أو اللعبة..." />
        </div>
        <div className="flex items-center text-sm text-muted-foreground">{orders?.length ?? 0} طلب</div>
      </div>

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow className="border-white/10">
              <TableHead className="text-right">رقم الطلب</TableHead>
              <TableHead className="text-right">اللعبة والباقة</TableHead>
              <TableHead className="text-right">بيانات اللاعب</TableHead>
              <TableHead className="text-right">المبلغ</TableHead>
              <TableHead className="text-right">التاريخ</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">تحديث الحالة والملاحظات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
            ) : !orders?.length ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">لا توجد طلبات بهذه الفلاتر</TableCell></TableRow>
            ) : orders.map(order => (
              <TableRow key={order.id} className="border-white/5">
                <TableCell className="font-bold text-primary">#{order.id}</TableCell>
                <TableCell>
                  <div className="font-bold">{order.gameName}</div>
                   <div className="text-xs text-muted-foreground">{order.productName || order.packageName}</div>
                </TableCell>
                <TableCell>
                  <div className="font-mono text-sm">{order.playerId}</div>
                  {order.serverId && <div className="text-xs text-muted-foreground">سيرفر: {order.serverId}</div>}
                  {order.productData && Object.entries(order.productData).map(([key, value]) => <div key={key} className="text-xs text-muted-foreground">{key}: {value}</div>)}
                </TableCell>
                <TableCell className="font-mono font-bold" dir="ltr">{order.totalPrice} {order.currency}</TableCell>
                <TableCell dir="ltr" className="text-right text-sm">{format(new Date(order.createdAt), "dd MMM HH:mm")}</TableCell>
                <TableCell><OrderStatusBadge status={order.status} /></TableCell>
                <TableCell className="min-w-[220px]">
                  <Select 
                    value={order.status}
                    onValueChange={(val) => handleStatusChange(order.id, val as OrderStatusUpdateStatus, order.notes)}
                  >
                    <SelectTrigger className="w-[130px] h-8 text-xs" dir="rtl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      <SelectItem value="pending">قيد المعالجة</SelectItem>
                      <SelectItem value="processing">جاري التنفيذ</SelectItem>
                      <SelectItem value="completed">مكتمل</SelectItem>
                      <SelectItem value="failed">فشل</SelectItem>
                      <SelectItem value="rejected">مرفوض</SelectItem>
                      <SelectItem value="refunded">مسترد</SelectItem>
                    </SelectContent>
                  </Select>
                  <Textarea
                    className="mt-2 min-h-16 text-xs"
                    placeholder="ملاحظة تظهر للمستخدم"
                    value={notes[order.id] ?? order.notes ?? ""}
                    onChange={(event) => setNotes((current) => ({ ...current, [order.id]: event.target.value }))}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2 w-full"
                    disabled={updateStatus.isPending}
                    onClick={() => handleStatusChange(order.id, order.status, order.notes)}
                  >
                    حفظ الملاحظة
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
