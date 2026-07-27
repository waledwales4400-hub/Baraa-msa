import { useState } from "react";
import { useGetAdminDeposits, useApproveDeposit, useRejectDeposit, getGetAdminDepositsQueryKey } from "@workspace/api-client-react";
import { AdminLayout } from "./layout";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Check, X, ImageIcon, ExternalLink, Key } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function AdminDeposits() {
  const { data: deposits, isLoading } = useGetAdminDeposits();
  const approve = useApproveDeposit();
  const reject = useRejectDeposit();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetAdminDepositsQueryKey() });
  }

  const handleApprove = (id: number) => {
    approve.mutate({ depositId: id }, {
      onSuccess: () => { toast({ title: "تم الموافقة على الإيداع بنجاح" }); invalidate(); },
      onError: (e: any) => toast({ variant: "destructive", title: "خطأ", description: e?.data?.error ?? e?.message }),
    });
  };

  const handleReject = () => {
    if (!rejectId) return;
    reject.mutate({ depositId: rejectId, data: { notes: rejectNote || "مرفوض من قبل الإدارة" } }, {
      onSuccess: () => {
        toast({ title: "تم رفض الإيداع" });
        invalidate();
        setRejectId(null);
        setRejectNote("");
      },
      onError: (e: any) => toast({ variant: "destructive", title: "خطأ", description: e?.data?.error ?? e?.message }),
    });
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">طلبات الإيداع</h1>
        <p className="text-muted-foreground">مراجعة إيصالات التحويل وإضافة الرصيد</p>
      </div>

      <div className="bg-card border border-white/10 rounded-xl overflow-x-auto">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow className="border-white/10">
              <TableHead className="text-right">المستخدم</TableHead>
              <TableHead className="text-right">طريقة الدفع</TableHead>
              <TableHead className="text-right">المبلغ</TableHead>
              <TableHead className="text-right">رمز التحويل</TableHead>
              <TableHead className="text-right">التاريخ</TableHead>
              <TableHead className="text-right">الإيصال</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
            ) : !deposits || deposits.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد طلبات إيداع</TableCell></TableRow>
            ) : deposits.map(dep => (
              <TableRow key={dep.id} className="border-white/5">
                <TableCell className="font-bold">{dep.username}</TableCell>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span>{dep.paymentMethod}</span>
                    <span className="text-xs text-muted-foreground">{dep.currency}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="font-mono font-bold text-primary" dir="ltr">
                    {Number(dep.amount).toLocaleString()} {dep.currency}
                  </span>
                </TableCell>
                <TableCell>
                  {(dep as any).transferCode ? (
                    <div className="flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="font-mono text-sm" dir="ltr">{(dep as any).transferCode}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </TableCell>
                <TableCell dir="ltr" className="text-right text-sm text-muted-foreground">
                  {format(new Date(dep.createdAt), "dd MMM HH:mm")}
                </TableCell>
                <TableCell>
                  {dep.proofImageUrl ? (
                    <div className="flex items-center gap-1">
                      <Dialog open={previewUrl === dep.proofImageUrl} onOpenChange={o => setPreviewUrl(o ? dep.proofImageUrl! : null)}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 px-2 gap-1">
                            <ImageIcon className="w-4 h-4" />
                            عرض
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-lg">
                          <DialogHeader>
                            <DialogTitle>صورة الإيصال</DialogTitle>
                          </DialogHeader>
                          <div className="flex flex-col items-center gap-4">
                            <img
                              src={dep.proofImageUrl.startsWith('/') ? `${import.meta.env.BASE_URL}${dep.proofImageUrl.slice(1)}` : dep.proofImageUrl}
                              alt="الإيصال"
                              className="max-w-full max-h-[60vh] object-contain rounded-lg border border-white/10"
                              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                            <a
                              href={dep.proofImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                              <ExternalLink className="w-4 h-4" />
                              فتح في تبويب جديد
                            </a>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">لا يوجد</span>
                  )}
                </TableCell>
                <TableCell>
                  {dep.status === 'pending' && <Badge variant="outline" className="bg-warning/10 text-warning">قيد المراجعة</Badge>}
                  {dep.status === 'approved' && <Badge variant="outline" className="bg-success/10 text-success">موافق عليه</Badge>}
                  {dep.status === 'rejected' && <Badge variant="outline" className="bg-destructive/10 text-destructive">مرفوض</Badge>}
                </TableCell>
                <TableCell>
                  {dep.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" className="bg-success hover:bg-success/90 text-success-foreground" onClick={() => handleApprove(dep.id)} disabled={approve.isPending}>
                        <Check className="w-4 h-4" />
                      </Button>

                      <Dialog open={rejectId === dep.id} onOpenChange={o => { if (!o) { setRejectId(null); setRejectNote(""); } }}>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="destructive" onClick={() => setRejectId(dep.id)} disabled={reject.isPending}>
                            <X className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-sm" dir="rtl">
                          <DialogHeader>
                            <DialogTitle>رفض الإيداع</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>سبب الرفض</Label>
                              <Input
                                value={rejectNote}
                                onChange={e => setRejectNote(e.target.value)}
                                placeholder="مثال: الإيصال غير واضح"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button variant="destructive" onClick={handleReject} disabled={reject.isPending} className="flex-1">رفض</Button>
                              <Button variant="outline" onClick={() => setRejectId(null)} className="flex-1">إلغاء</Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminLayout>
  );
}
