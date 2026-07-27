import { useState, useRef } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useGetSettings, getGetDepositsQueryKey, getGetWalletQueryKey, getGetTransactionsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UploadCloud, ImageIcon, X, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** Send deposit as multipart/form-data so the server can receive the proof image file */
async function submitDeposit(data: {
  amount: number;
  paymentMethodId: number;
  currency: string;
  proofImage?: File | null;
  transferCode?: string;
}): Promise<unknown> {
  const formData = new FormData();
  formData.append("amount", String(data.amount));
  formData.append("paymentMethodId", String(data.paymentMethodId));
  formData.append("currency", data.currency);
  if (data.proofImage) {
    formData.append("proofImage", data.proofImage);
  }
  if (data.transferCode) {
    formData.append("transferCode", data.transferCode);
  }

  const res = await fetch(`${import.meta.env.BASE_URL}api/deposits`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as any).error ?? "فشل تقديم الطلب");
  }
  return res.json();
}

export function DepositForm({ onSuccess }: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: settings, isLoading: settingsLoading } = useGetSettings();

  const [selectedMethodId, setSelectedMethodId] = useState<string>("");
  const [currency, setCurrency] = useState<"USD" | "SYP">("SYP");
  const [amount, setAmount] = useState<string>("");
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [transferCode, setTransferCode] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: submitDeposit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetDepositsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetWalletQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
      toast({ title: "تم تقديم طلب الإيداع بنجاح", description: "سيتم مراجعة الطلب قريباً وإضافة الرصيد" });
      // Reset
      setAmount("");
      setSelectedMethodId("");
      setProofImage(null);
      setPreview(null);
      setTransferCode("");
      if (onSuccess) onSuccess();
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "حدث خطأ", description: err.message });
    },
  });

  const activeMethods = settings?.paymentMethods ?? [];
  const selectedMethod = activeMethods.find(m => String(m.id) === selectedMethodId);
  // Check if this method supports both currencies (field added to API)
  const methodSupportsBoth = (selectedMethod as any)?.supportsBothCurrencies === true;
  // Check if this is Syriatel Cash (needs transfer code)
  const isSyriatelCash = selectedMethod?.slug === "syriatel_cash";

  // Auto-set currency when method changes
  function onMethodChange(value: string) {
    setSelectedMethodId(value);
    setTransferCode("");
    const method = activeMethods.find(m => String(m.id) === value);
    if (method) {
      // If method supports both, keep current currency choice; otherwise force method currency
      if (!(method as any).supportsBothCurrencies) {
        setCurrency(method.currency as "USD" | "SYP");
      }
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setProofImage(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
    } else {
      setPreview(null);
    }
  }

  function clearFile() {
    setProofImage(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const minAmount = currency === "SYP"
    ? (settings?.minDepositSyp ?? 0)
    : (settings?.minDepositUsd ?? 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!selectedMethodId) { toast({ variant: "destructive", description: "اختر طريقة الدفع أولاً" }); return; }
    if (!amt || amt <= 0) { toast({ variant: "destructive", description: "أدخل مبلغاً صحيحاً" }); return; }
    if (minAmount && amt < minAmount) {
      toast({ variant: "destructive", description: `أقل مبلغ للإيداع هو ${minAmount.toLocaleString()} ${currency}` });
      return;
    }
    if (isSyriatelCash && !transferCode.trim()) {
      toast({ variant: "destructive", description: "أدخل رمز التحويل الخاص بسيريتل كاش" });
      return;
    }
    mutation.mutate({
      amount: amt,
      paymentMethodId: Number(selectedMethodId),
      currency,
      proofImage,
      transferCode: isSyriatelCash ? transferCode.trim() : undefined,
    });
  }

  if (settingsLoading) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  if (activeMethods.length === 0) {
    return (
      <Alert>
        <Info className="w-4 h-4" />
        <AlertDescription>لا توجد طرق دفع متاحة حالياً. يرجى التواصل مع الدعم.</AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Method */}
      <div className="space-y-2">
        <Label>طريقة الدفع</Label>
        <Select value={selectedMethodId} onValueChange={onMethodChange}>
          <SelectTrigger dir="rtl">
            <SelectValue placeholder="اختر طريقة الدفع" />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {activeMethods.map(m => (
              <SelectItem key={m.id} value={String(m.id)}>
                <span className="flex items-center gap-2">
                  {m.name}
                  {(m as any).supportsBothCurrencies
                    ? <span className="text-xs text-muted-foreground">(USD / SYP)</span>
                    : <span className="text-xs text-muted-foreground">({m.currency})</span>
                  }
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Currency selector — only for methods supporting both */}
      {selectedMethod && methodSupportsBoth && (
        <div className="space-y-2">
          <Label>العملة</Label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCurrency("SYP")}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                currency === "SYP"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-white/10 bg-secondary/30 text-muted-foreground hover:border-white/20"
              }`}
            >
              ليرة سورية (SYP)
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                currency === "USD"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-white/10 bg-secondary/30 text-muted-foreground hover:border-white/20"
              }`}
            >
              دولار أمريكي (USD)
            </button>
          </div>
        </div>
      )}

      {/* Method details / instructions */}
      {selectedMethod && (
        <div className="rounded-xl bg-secondary/40 border border-white/10 p-4 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-semibold text-sm">{selectedMethod.name}</span>
            <span className="font-mono font-bold text-primary text-sm" dir="ltr">{selectedMethod.accountNumber}</span>
          </div>
          <p className="text-sm text-muted-foreground">{selectedMethod.instructions}</p>
        </div>
      )}

      {/* Transfer Code — only for Syriatel Cash */}
      {isSyriatelCash && (
        <div className="space-y-2">
          <Label>
            رمز التحويل <span className="text-destructive">*</span>
          </Label>
          <Input
            type="text"
            dir="ltr"
            className="text-left font-mono"
            placeholder="أدخل رمز التحويل من سيريتل كاش"
            value={transferCode}
            onChange={e => setTransferCode(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            رمز التحويل الظاهر بعد إتمام عملية التحويل عبر سيريتل كاش
          </p>
        </div>
      )}

      {/* Amount */}
      <div className="space-y-2">
        <Label>المبلغ</Label>
        <div className="relative">
          <Input
            type="number"
            dir="ltr"
            className="text-left font-mono pl-16"
            placeholder="0"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            min={minAmount || 0}
          />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-sm">
            {currency}
          </span>
        </div>
        {minAmount > 0 && (
          <p className="text-xs text-muted-foreground">
            الحد الأدنى: {minAmount.toLocaleString()} {currency}
          </p>
        )}
        {settings && currency === "SYP" && amount && (
          <p className="text-xs text-muted-foreground">
            ≈ ${(parseFloat(amount) / settings.exchangeRate).toFixed(2)} USD (سعر الصرف: {settings.exchangeRate.toLocaleString()} ل.س/$)
          </p>
        )}
        {settings && currency === "USD" && amount && (
          <p className="text-xs text-muted-foreground">
            ≈ {(parseFloat(amount) * settings.exchangeRate).toLocaleString()} ل.س (سعر الصرف: {settings.exchangeRate.toLocaleString()} ل.س/$)
          </p>
        )}
      </div>

      {/* Proof Image Upload */}
      <div className="space-y-2">
        <Label>صورة إيصال الدفع</Label>
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onFileChange}
        />

        {preview ? (
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-secondary/20">
            <img src={preview} alt="إيصال الدفع" className="w-full max-h-48 object-contain" />
            <button
              type="button"
              onClick={clearFile}
              className="absolute top-2 left-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center hover:bg-black/80 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-white/20 rounded-xl p-6 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors"
          >
            <UploadCloud className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">انقر لرفع صورة الإيصال من جهازك</p>
            <p className="text-xs text-muted-foreground/60 mt-1">JPEG, PNG, WebP — حتى 5MB</p>
          </button>
        )}

        {!preview && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <ImageIcon className="w-3 h-3" />
            إرفاق الإيصال يسرّع عملية مراجعة طلبك
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
        تأكيد الإيداع
      </Button>
    </form>
  );
}
