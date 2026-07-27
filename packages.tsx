import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetGamePackages,
  useGetGame,
  useCreatePackage,
  useUpdatePackage,
  useDeletePackage,
  useGetSettings,
  getGetGameQueryKey,
  getGetGamePackagesQueryKey,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "./layout";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, ChevronRight, Loader2, DollarSign } from "lucide-react";

type PkgForm = {
  name: string;
  amount: string;
  price: string;
  currency: "USD" | "SYP";
  priceUsd: string;
  priceSyp: string;
  originalPrice: string;
  description: string;
  isActive: boolean;
};

const EMPTY_FORM: PkgForm = {
  name: "",
  amount: "",
  price: "",
  currency: "USD",
  priceUsd: "",
  priceSyp: "",
  originalPrice: "",
  description: "",
  isActive: true,
};

export default function AdminPackages() {
  const { gameId } = useParams();
  const { data: game } = useGetGame(Number(gameId), { query: { enabled: !!gameId, queryKey: getGetGameQueryKey(Number(gameId)) } });
  const { data: packages, isLoading } = useGetGamePackages(Number(gameId), { query: { enabled: !!gameId, queryKey: getGetGamePackagesQueryKey(Number(gameId)) } });
  const { data: settings } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });

  const create = useCreatePackage();
  const update = useUpdatePackage();
  const del = useDeletePackage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<PkgForm>(EMPTY_FORM);

  const exchangeRate = settings?.exchangeRate ?? 14500;

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetGamePackagesQueryKey(Number(gameId)) });
  }

  function openCreate() {
    setEditId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(pkg: any) {
    setEditId(pkg.id);
    setForm({
      name: pkg.name ?? "",
      amount: pkg.amount ?? "",
      price: pkg.price ?? "",
      currency: (pkg.currency as "USD" | "SYP") ?? "USD",
      priceUsd: pkg.priceUsd ?? "",
      priceSyp: pkg.priceSyp ?? "",
      originalPrice: pkg.originalPrice ?? "",
      description: pkg.description ?? "",
      isActive: pkg.isActive ?? true,
    });
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.amount || !form.price) {
      toast({ variant: "destructive", description: "الاسم والكمية والسعر مطلوبة" });
      return;
    }

    const extraFields = {
      priceUsd: form.priceUsd ? Number(form.priceUsd) : undefined,
      priceSyp: form.priceSyp ? Number(form.priceSyp) : undefined,
    };

    try {
      if (editId) {
        await update.mutateAsync({
          packageId: editId,
          data: {
            name: form.name,
            amount: form.amount,
            price: Number(form.price),
            currency: form.currency,
            originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
            description: form.description || undefined,
            isActive: form.isActive,
            ...extraFields,
          } as any,
        });
        toast({ title: "تم تحديث الباقة" });
      } else {
        await create.mutateAsync({
          gameId: Number(gameId),
          data: {
            name: form.name,
            amount: form.amount,
            price: Number(form.price),
            currency: form.currency,
            originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
            description: form.description || undefined,
            ...extraFields,
          } as any,
        });
        toast({ title: "تمت إضافة الباقة" });
      }
      invalidate();
      setDialogOpen(false);
    } catch {
      toast({ variant: "destructive", description: "حدث خطأ، حاول مجدداً" });
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`هل أنت متأكد من حذف الباقة «${name}»؟`)) return;
    try {
      await del.mutateAsync({ packageId: id });
      invalidate();
      toast({ title: "تم حذف الباقة" });
    } catch {
      toast({ variant: "destructive", description: "فشل الحذف" });
    }
  }

  // Auto-compute missing price from exchange rate
  function onPriceUsdChange(val: string) {
    setForm(p => ({
      ...p,
      priceUsd: val,
      priceSyp: p.priceSyp || (val ? String(Math.round(Number(val) * exchangeRate)) : ""),
    }));
  }
  function onPriceSypChange(val: string) {
    setForm(p => ({
      ...p,
      priceSyp: val,
      priceUsd: p.priceUsd || (val ? (Number(val) / exchangeRate).toFixed(2) : ""),
    }));
  }

  return (
    <AdminLayout>
      <div className="mb-4">
        <Link href="/admin/games">
          <Button variant="ghost" className="text-muted-foreground -ml-2 hover:text-white">
            <ChevronRight className="w-4 h-4 ml-1" /> عودة للألعاب
          </Button>
        </Link>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">باقات {game?.name || "اللعبة"}</h1>
          <p className="text-muted-foreground">إدارة الباقات والأسعار بالدولار والليرة السورية</p>
        </div>
        <Button className="bg-primary text-primary-foreground" onClick={openCreate}>
          <Plus className="w-4 h-4 ml-2" /> إضافة باقة
        </Button>
      </div>

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow className="border-white/10">
              <TableHead className="text-right">اسم الباقة</TableHead>
              <TableHead className="text-right">الكمية</TableHead>
              <TableHead className="text-right">السعر الرئيسي</TableHead>
              <TableHead className="text-right">USD</TableHead>
              <TableHead className="text-right">SYP</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
            ) : packages?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">لا توجد باقات. أضف باقة جديدة.</TableCell></TableRow>
            ) : packages?.map(pkg => {
              const p = pkg as any;
              const priceUsd = p.priceUsd || (pkg.currency === "USD" ? pkg.price : (Number(pkg.price) / exchangeRate).toFixed(2));
              const priceSyp = p.priceSyp || (pkg.currency === "SYP" ? pkg.price : String(Math.round(Number(pkg.price) * exchangeRate)));
              return (
                <TableRow key={pkg.id} className="border-white/5 hover:bg-white/[0.02]">
                  <TableCell className="font-bold">{pkg.name}</TableCell>
                  <TableCell className="text-muted-foreground">{pkg.amount}</TableCell>
                  <TableCell className="font-mono text-primary" dir="ltr">{pkg.price} {pkg.currency}</TableCell>
                  <TableCell className="font-mono text-sm" dir="ltr">${Number(priceUsd).toFixed(2)}</TableCell>
                  <TableCell className="font-mono text-sm" dir="ltr">{Number(priceSyp).toLocaleString()} ل.س</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded text-xs ${pkg.isActive ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                      {pkg.isActive ? 'نشط' : 'معطل'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-white" onClick={() => openEdit(pkg)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(pkg.id, pkg.name)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent dir="rtl" className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "تعديل الباقة" : "إضافة باقة جديدة"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>اسم الباقة</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="60 UC" required />
              </div>
              <div className="space-y-2">
                <Label>الكمية / الوصف</Label>
                <Input value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="60 UC" required />
              </div>
            </div>

            {/* Primary price */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>السعر الرئيسي</Label>
                <Input type="number" dir="ltr" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="0.00" required />
              </div>
              <div className="space-y-2">
                <Label>العملة الرئيسية</Label>
                <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v as "USD" | "SYP" }))}>
                  <SelectTrigger dir="rtl"><SelectValue /></SelectTrigger>
                  <SelectContent dir="rtl">
                    <SelectItem value="USD">دولار (USD)</SelectItem>
                    <SelectItem value="SYP">ليرة سورية (SYP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Dual pricing */}
            <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold">عرض السعر بالعملتين</span>
                <span className="text-xs text-muted-foreground">(اختياري — يُحسب تلقائياً من سعر الصرف)</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">سعر USD مخصص ($)</Label>
                  <Input type="number" dir="ltr" value={form.priceUsd} onChange={e => onPriceUsdChange(e.target.value)} placeholder="تلقائي" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">سعر SYP مخصص (ل.س)</Label>
                  <Input type="number" dir="ltr" value={form.priceSyp} onChange={e => onPriceSypChange(e.target.value)} placeholder="تلقائي" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                سعر الصرف الحالي: {exchangeRate.toLocaleString()} ل.س لكل دولار
              </p>
            </div>

            <div className="space-y-2">
              <Label>السعر الأصلي قبل الخصم (اختياري)</Label>
              <Input type="number" dir="ltr" value={form.originalPrice} onChange={e => setForm(p => ({ ...p, originalPrice: e.target.value }))} placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label>وصف إضافي (اختياري)</Label>
              <Textarea rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="معلومات إضافية عن الباقة" />
            </div>

            {editId && (
              <div className="flex items-center gap-3">
                <Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} />
                <Label>{form.isActive ? "الباقة نشطة" : "الباقة معطلة"}</Label>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1" disabled={create.isPending || update.isPending}>
                {(create.isPending || update.isPending) && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
                {editId ? "حفظ التعديلات" : "إضافة الباقة"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">إلغاء</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
