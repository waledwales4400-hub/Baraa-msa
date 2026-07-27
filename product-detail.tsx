import { useMemo, useState } from "react";
import { useLocation, useParams } from "wouter";
import {
  getGetGameQueryKey,
  getGetOrdersQueryKey,
  getGetProductQueryKey,
  getGetWalletQueryKey,
  useCreateOrder,
  useGetGame,
  useGetProduct,
  useGetWallet,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShoppingBag } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function ProductDetail() {
  const { productId } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const numericProductId = Number(productId);
  const productQuery = useGetProduct(numericProductId, {
    query: { enabled: Number.isFinite(numericProductId), queryKey: getGetProductQueryKey(numericProductId) },
  });
  const gameQuery = useGetGame(productQuery.data?.gameId ?? 0, {
    query: { enabled: !!productQuery.data?.gameId, queryKey: getGetGameQueryKey(productQuery.data?.gameId ?? 0) },
  });
  const walletQuery = useGetWallet();
  const createOrder = useCreateOrder();

  const [playerId, setPlayerId] = useState("");
  const [serverId, setServerId] = useState("");
  const [productData, setProductData] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const product = productQuery.data;
  const game = gameQuery.data;
  const requiredFields = useMemo(() => {
    const gameFields = game?.requiredFields ?? [
      "playerId",
      ...(game?.requiresServerId ? ["serverId"] : []),
    ];
    return [...new Set([...gameFields, ...(product?.requiredFields ?? [])])];
  }, [game?.requiredFields, game?.requiresServerId, product?.requiredFields]);
  const price = Number(product?.price ?? 0);
  const currency = product?.currency ?? "USD";
  const balance = Number(currency === "SYP" ? walletQuery.data?.balanceSyp : walletQuery.data?.balance);
  const hasEnoughBalance = balance >= price;
  const isLoading = productQuery.isLoading || (!!product?.gameId && gameQuery.isLoading);

  const handleSubmit = () => {
    setSubmitted(true);
    const missingField = requiredFields.find((field) => {
      if (field === "playerId") return !playerId.trim();
      if (field === "serverId") return !serverId.trim();
      return !productData[field]?.trim();
    });
    if (missingField) {
      toast({ variant: "destructive", description: `أدخل ${fieldLabel(missingField, game)} أولاً` });
      return;
    }
    if (!hasEnoughBalance) {
      toast({ variant: "destructive", description: "رصيد المحفظة غير كافٍ لهذا المنتج" });
      return;
    }

    createOrder.mutate(
      {
        data: {
          productId: numericProductId,
          playerId: playerId.trim(),
          serverId: requiredFields.includes("serverId") ? serverId.trim() : undefined,
          productData: Object.keys(productData).length ? productData : undefined,
        },
      },
      {
        onSuccess: (order) => {
          queryClient.invalidateQueries({ queryKey: getGetWalletQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
          toast({ title: "تم إنشاء الطلب", description: "يمكنك متابعة حالته من سجل الطلبات" });
          setLocation(`/orders/${order.id}`);
        },
        onError: (error: any) => {
          toast({ variant: "destructive", title: "تعذر إنشاء الطلب", description: error?.data?.error || error?.message || "حدث خطأ غير متوقع" });
        },
      },
    );
  };

  if (isLoading) {
    return <div className="min-h-[70dvh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (!product || !game) {
    return <div className="min-h-[70dvh] flex items-center justify-center text-muted-foreground">المنتج غير موجود</div>;
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10" dir="rtl">
      <Button variant="ghost" className="mb-6" onClick={() => setLocation(`/games/${game.id}`)} data-testid="button-back-game">
        <ArrowRight className="ml-2 h-4 w-4" /> العودة إلى {game.name}
      </Button>
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="secondary">{game.name}</Badge>
            <Badge variant="outline" className="text-success border-success/30">متاح الآن</Badge>
          </div>
          <h1 className="text-3xl font-black md:text-4xl" data-testid="text-product-name">{product.name}</h1>
          <p className="mt-2 text-muted-foreground">أدخل بيانات الحساب لإتمام الشحن بأمان.</p>
        </div>
        <ShoppingBag className="hidden h-12 w-12 text-primary/70 md:block" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="border-white/10 bg-card">
          <CardHeader><CardTitle>بيانات الشحن</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {requiredFields.includes("playerId") && <div className="space-y-2">
              <Label htmlFor="product-player-id">{game.playerIdLabel || "معرف اللاعب"}</Label>
              <Input id="product-player-id" value={playerId} onChange={(event) => setPlayerId(event.target.value)} dir="ltr" className="text-left" placeholder={game.playerIdLabel || "أدخل معرف اللاعب"} data-testid="input-product-player-id" />
              {submitted && !playerId.trim() && <p className="text-xs text-destructive">هذا الحقل مطلوب</p>}
            </div>}
            {requiredFields.includes("serverId") && (
              <div className="space-y-2">
                <Label htmlFor="product-server-id">{game.serverIdLabel || "السيرفر"}</Label>
                <Input id="product-server-id" value={serverId} onChange={(event) => setServerId(event.target.value)} dir="ltr" className="text-left" placeholder={game.serverIdLabel || "أدخل السيرفر"} data-testid="input-product-server-id" />
                {submitted && !serverId.trim() && <p className="text-xs text-destructive">هذا الحقل مطلوب</p>}
              </div>
            )}
            {requiredFields.filter((field) => !["playerId", "serverId"].includes(field)).length > 0 && (
              <div className="border-t border-white/10 pt-5">
                <p className="mb-4 font-bold">بيانات المنتج</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {requiredFields.filter((field) => !["playerId", "serverId"].includes(field)).map((field) => (
                    <div className="space-y-2" key={field}>
                      <Label htmlFor={`product-field-${field}`}>{fieldLabel(field, game)}</Label>
                      <Input id={`product-field-${field}`} value={productData[field] || ""} onChange={(event) => setProductData((current) => ({ ...current, [field]: event.target.value }))} data-testid={`input-product-field-${field}`} />
                      {submitted && !productData[field]?.trim() && <p className="text-xs text-destructive">هذا الحقل مطلوب</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit border-primary/20 bg-card/90 lg:sticky lg:top-24">
          <CardHeader><CardTitle>ملخص الشراء</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="text-muted-foreground">المنتج</span>
              <span className="max-w-[170px] text-left font-bold">{product.name}</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-muted-foreground">السعر</span>
              <span className="font-mono text-2xl font-black text-primary" dir="ltr" data-testid="text-product-price">{product.price} {currency}</span>
            </div>
            <div className="rounded-lg bg-secondary/60 p-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">رصيد المحفظة</span>
                <span className="font-mono font-bold" dir="ltr" data-testid="text-wallet-balance">{Number.isFinite(balance) ? balance : 0} {currency}</span>
              </div>
            </div>
            {!hasEnoughBalance && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>رصيدك الحالي لا يكفي. اشحن المحفظة ثم عد لإتمام الطلب.</AlertDescription>
              </Alert>
            )}
            {hasEnoughBalance && <div className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" /> الدفع من رصيد المحفظة</div>}
            <Button className="h-12 w-full text-base" disabled={createOrder.isPending || !hasEnoughBalance} onClick={handleSubmit} data-testid="button-submit-product-order">
              {createOrder.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              تأكيد الشراء
            </Button>
            {!hasEnoughBalance && <Button variant="outline" className="w-full" onClick={() => setLocation("/wallet")} data-testid="button-product-wallet">شحن المحفظة</Button>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function fieldLabel(field: string, game?: { playerIdLabel?: string; serverIdLabel?: string | null }) {
  if (field === "playerId") return game?.playerIdLabel || "معرف اللاعب";
  if (field === "serverId") return game?.serverIdLabel || "معرف السيرفر";
  return field;
}