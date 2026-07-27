import { useState } from "react";
import {
  useGetAdminPaymentMethods,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  useDeletePaymentMethod,
  getGetAdminPaymentMethodsQueryKey,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "./layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, CreditCard } from "lucide-react";

type MethodForm = {
  slug: string;
  name: string;
  accountNumber: string;
  instructions: string;
  currency: "USD" | "SYP";
  supportsBothCurrencies: boolean;
  isActive: boolean;
  sortOrder: number;
};

const EMPTY_FORM: MethodForm = {
  slug: "",
  name: "",
  accountNumber: "",
  instructions: "",
  currency: "SYP",
  supportsBothCurrencies: false,
  isActive: true,
  sortOrder: 0,
};

const PRESETS = [
  { slug: "syriatel_cash", name: "سيريتل كاش", currency: "SYP" as const, supportsBothCurrencies: false },
  { slug: "sham_cash", name: "شام كاش", currency: "SYP" as const, supportsBothCurrencies: true },
];

export default function AdminPaymentMethods() {
  const { data: methods, isLoading } = useGetAdminPaymentMethods();
  const create = useCreatePaymentMethod();
  const update = useUpdatePaymentMethod();
  const del = useDeletePaymentMethod();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MethodForm>(EMPTY_FORM);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetAdminPaymentMethodsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
  }

  function applyPreset(preset: typeof PRESETS[0]) {
    setForm(prev => ({
      ...prev,
      slug: preset.slug,
      name: preset.name,
      currency: preset.currency,
      supportsBothCurrencies: preset.supportsBothCurrencies,
    }));
  }

  async function handleCreate() {
    try {
      await create.mutateAsync({ data: form as any });
      invalidate();
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      toast({ title: "تم إضافة طريقة الدفع بنجاح" });
    } catch {
      toast({ variant: "destructive", title: "حدث خطأ أثناء الإضافة" });
    }
  }

  async function handleUpdate() {
    if (!editId) return;
    try {
      await update.mutateAsync({ methodId: editId, data: form as any });
      invalidate();
      setEditId(null);
      toast({ title: "تم التعديل بنجاح" });
    } catch {
      toast({ variant: "destructive", title: "حدث خطأ أثناء التعديل" });
    }
  }

  async function handleToggle(id: number, current: boolean) {
    try {
      await update.mutateAsync({ methodId: id, data: { isActive: !current } as any });
      invalidate();
    } catch {
      toast({ variant: "destructive", title: "حدث خطأ" });
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("هل أنت متأكد من حذف طريقة الدفع؟")) return;
    try {
      await del.mutateAsync({ methodId: id });
      invalidate();
      toast({ title: "تم الحذف بنجاح" });
    } catch {
      toast({ variant: "destructive", title: "حدث خطأ أثناء الحذف" });
    }
  }

  function openEdit(method: NonNullable<typeof methods>[0]) {
    setForm({
      slug: method.slug,
      name: method.name,
      accountNumber: method.accountNumber,
      instructions: method.instructions,
      currency: method.currency as "USD" | "SYP",
      supportsBothCurrencies: (method as any).supportsBothCurrencies ?? false,
      isActive: method.isActive,
      sortOrder: method.sortOrder,
    });
    setEditId(method.id);
  }

  const MethodFormFields = () => (
    <div className="space-y-4">
      {/* Presets */}
      <div className="space-y-2">
        <Label>اختيار سريع</Label>
        <div className="flex gap-2 flex-wrap">
          {PRESETS.map(p => (
            <Button key={p.slug} type="button" variant="outline" size="sm" onClick={() => applyPreset(p)}>
              {p.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الاسم المعروض</Label>
          <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="سيريتل كاش" />
        </div>
        <div className="space-y-2">
          <Label>المعرّف (slug)</Label>
          <Input dir="ltr" className="text-left" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="syriatel_cash" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>رقم الحساب / رقم الهاتف</Label>
        <Input dir="ltr" className="text-left" value={form.accountNumber} onChange={e => setForm(p => ({ ...p, accountNumber: e.target.value }))} placeholder="09xxxxxxxx" />
      </div>

      <div className="space-y-2">
        <Label>تعليمات الدفع</Label>
        <Textarea rows={3} value={form.instructions} onChange={e => setForm(p => ({ ...p, instructions: e.target.value }))} placeholder="قم بإرسال المبلغ على الرقم أعلاه، ثم ارفع صورة الإيصال..." />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>العملة الافتراضية</Label>
          <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v as "USD" | "SYP" }))}>
            <SelectTrigger dir="rtl"><SelectValue /></SelectTrigger>
            <SelectContent dir="rtl">
              <SelectItem value="SYP">ليرة سورية (SYP)</SelectItem>
              <SelectItem value="USD">دولار أمريكي (USD)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>الترتيب</Label>
          <Input type="number" dir="ltr" className="text-left" value={form.sortOrder} onChange={e => setForm(p => ({ ...p, sortOrder: Number(e.target.value) }))} />
        </div>
      </div>

      {/* Supports both currencies toggle */}
      <div className="rounded-lg border border-white/10 bg-secondary/20 p-3 space-y-2">
        <div className="flex items-center gap-3">
          <Switch
            checked={form.supportsBothCurrencies}
            onCheckedChange={v => setForm(p => ({ ...p, supportsBothCurrencies: v }))}
          />
          <div>
            <Label>يدعم USD و SYP معاً</Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              عند التفعيل يظهر للمستخدم خيار اختيار العملة (مناسب لشام كاش)
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} />
        <Label>{form.isActive ? "مفعّل" : "معطّل"}</Label>
      </div>
    </div>
  );

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">طرق الدفع</h1>
          <p className="text-muted-foreground">إدارة طرق الإيداع المتاحة للمستخدمين</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setForm(EMPTY_FORM)}>
              <Plus className="w-4 h-4 ml-2" />
              إضافة طريقة دفع
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>إضافة طريقة دفع جديدة</DialogTitle>
            </DialogHeader>
            <MethodFormFields />
            <div className="flex gap-2 pt-4">
              <Button onClick={handleCreate} disabled={create.isPending} className="flex-1">
                {create.isPending ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
                إضافة
              </Button>
              <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1">إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : !methods || methods.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <CreditCard className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد طرق دفع. أضف طريقة جديدة.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {methods.map(method => (
            <div key={method.id} className="bg-card border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-bold text-lg">{method.name}</span>
                  {(method as any).supportsBothCurrencies ? (
                    <Badge variant="outline" className="border-purple-500/30 text-purple-400">USD / SYP</Badge>
                  ) : (
                    <Badge variant="outline" className={method.currency === "SYP" ? "border-blue-500/30 text-blue-400" : "border-green-500/30 text-green-400"}>
                      {method.currency}
                    </Badge>
                  )}
                  <Badge variant="outline" className={method.isActive ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"}>
                    {method.isActive ? "مفعّل" : "معطّل"}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground" dir="ltr">{method.slug}</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">رقم الحساب:</span>
                  <span className="font-mono font-semibold" dir="ltr">{method.accountNumber}</span>
                </div>
                <p className="text-sm text-muted-foreground">{method.instructions}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Switch checked={method.isActive} onCheckedChange={() => handleToggle(method.id, method.isActive)} />

                <Dialog open={editId === method.id} onOpenChange={o => { if (!o) setEditId(null); }}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="icon" onClick={() => openEdit(method)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg" dir="rtl">
                    <DialogHeader>
                      <DialogTitle>تعديل طريقة الدفع</DialogTitle>
                    </DialogHeader>
                    <MethodFormFields />
                    <div className="flex gap-2 pt-4">
                      <Button onClick={handleUpdate} disabled={update.isPending} className="flex-1">
                        {update.isPending ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
                        حفظ
                      </Button>
                      <Button variant="outline" onClick={() => setEditId(null)} className="flex-1">إلغاء</Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button variant="destructive" size="icon" onClick={() => handleDelete(method.id)} disabled={del.isPending}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
