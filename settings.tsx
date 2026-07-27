import { useState } from "react";
import { useGetAdminSettings, useUpdateAdminSetting, getGetAdminSettingsQueryKey, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "./layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, DollarSign, Phone, TrendingUp } from "lucide-react";

type SettingsMap = {
  exchange_rate?: string;
  min_deposit_usd?: string;
  min_deposit_syp?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_address?: string;
};

export default function AdminSettings() {
  const { data: settings, isLoading } = useGetAdminSettings();
  const updateSetting = useUpdateAdminSetting();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState<SettingsMap>({});
  const [saving, setSaving] = useState<string | null>(null);

  const currentSettings: SettingsMap = { ...(settings as SettingsMap ?? {}), ...form };

  async function save(key: keyof SettingsMap) {
    const value = currentSettings[key];
    if (value === undefined) return;
    setSaving(key);
    try {
      await updateSetting.mutateAsync({ data: { key, value } });
      queryClient.invalidateQueries({ queryKey: getGetAdminSettingsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      toast({ title: "تم الحفظ بنجاح" });
    } catch {
      toast({ variant: "destructive", title: "حدث خطأ أثناء الحفظ" });
    } finally {
      setSaving(null);
    }
  }

  function field(key: keyof SettingsMap) {
    return {
      value: currentSettings[key] ?? "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm(prev => ({ ...prev, [key]: e.target.value })),
    };
  }

  if (isLoading) {
    return <AdminLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">إعدادات المنصة</h1>
        <p className="text-muted-foreground">إدارة سعر الصرف، الحدود الدنيا، ومعلومات التواصل</p>
      </div>

      <div className="grid gap-6 max-w-2xl">
        {/* Currency / Exchange Rate */}
        <Card className="border-white/10">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>سعر الصرف</CardTitle>
            </div>
            <CardDescription>عدد الليرات السورية (SYP) مقابل كل دولار أمريكي (USD)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>سعر الصرف (ل.س لكل $1)</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" dir="ltr" className="text-left font-mono pl-14" {...field("exchange_rate")} />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-mono">SYP</span>
                </div>
                <Button onClick={() => save("exchange_rate")} disabled={saving === "exchange_rate"} className="shrink-0">
                  {saving === "exchange_rate" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                مثال: إذا أدخلت 14500، فإن $1 = 14,500 ل.س
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Minimum Deposits */}
        <Card className="border-white/10">
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              <CardTitle>الحدود الدنيا للإيداع</CardTitle>
            </div>
            <CardDescription>أقل مبلغ يمكن للمستخدم إيداعه بكل عملة</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>الحد الأدنى بالدولار (USD)</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" dir="ltr" className="text-left font-mono pl-14" {...field("min_deposit_usd")} />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-mono">USD</span>
                </div>
                <Button onClick={() => save("min_deposit_usd")} disabled={saving === "min_deposit_usd"}>
                  {saving === "min_deposit_usd" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>الحد الأدنى بالليرة السورية (SYP)</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" dir="ltr" className="text-left font-mono pl-14" {...field("min_deposit_syp")} />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-mono">SYP</span>
                </div>
                <Button onClick={() => save("min_deposit_syp")} disabled={saving === "min_deposit_syp"}>
                  {saving === "min_deposit_syp" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Info */}
        <Card className="border-white/10">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-primary" />
              <CardTitle>معلومات التواصل</CardTitle>
            </div>
            <CardDescription>تظهر لمستخدمي المنصة عند الحاجة للدعم</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>رقم الهاتف / واتساب</Label>
              <div className="flex gap-2">
                <Input dir="ltr" className="text-left" placeholder="+963 xxx xxx xxx" {...field("contact_phone")} />
                <Button onClick={() => save("contact_phone")} disabled={saving === "contact_phone"}>
                  {saving === "contact_phone" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <div className="flex gap-2">
                <Input dir="ltr" className="text-left" type="email" placeholder="support@example.com" {...field("contact_email")} />
                <Button onClick={() => save("contact_email")} disabled={saving === "contact_email"}>
                  {saving === "contact_email" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>معلومات إضافية (روابط تيليجرام، إنستغرام، ...)</Label>
              <Textarea rows={3} placeholder="رابط قناة التيليجرام، صفحة الفيسبوك..." {...field("contact_address")} />
              <Button onClick={() => save("contact_address")} disabled={saving === "contact_address"} className="w-full">
                {saving === "contact_address" ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Save className="w-4 h-4 ml-2" />}
                حفظ المعلومات الإضافية
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
