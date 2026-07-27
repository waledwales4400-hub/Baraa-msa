import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useGetGame, 
  useGetGamePackages, 
  useGetWallet, 
  useCreateOrder,
  useGetProducts,
  useGetSettings,
  getGetProductsQueryKey,
  getGetGameQueryKey,
  getGetGamePackagesQueryKey,
  getGetWalletQueryKey,
  getGetOrdersQueryKey,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertCircle, ChevronRight, Gem, Package as PackageIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export default function GameDetail() {
  const { gameId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: game, isLoading: isLoadingGame } = useGetGame(Number(gameId), { 
    query: { enabled: !!gameId, queryKey: getGetGameQueryKey(Number(gameId)) } 
  });
  
  const { data: packages, isLoading: isLoadingPackages } = useGetGamePackages(Number(gameId), {
    query: { enabled: !!gameId, queryKey: getGetGamePackagesQueryKey(Number(gameId)) }
  });
  
  const { data: wallet } = useGetWallet();
  const { data: settings } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const createOrder = useCreateOrder();
  const { data: products, isLoading: isLoadingProducts } = useGetProducts({ gameId: Number(gameId) }, {
    query: { enabled: !!gameId, queryKey: getGetProductsQueryKey({ gameId: Number(gameId) }) }
  });

  const [selectedPkgId, setSelectedPkgId] = useState<number | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [serverId, setServerId] = useState("");
  const [gameData, setGameData] = useState<Record<string, string>>({});

  if (isLoadingGame || isLoadingPackages || isLoadingProducts) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!game) {
    return <div className="min-h-screen flex items-center justify-center text-xl text-muted-foreground">اللعبة غير موجودة</div>;
  }

  const activePackages = packages?.filter(p => p.isActive) || [];
  const selectedPkg = activePackages.find(p => p.id === selectedPkgId);
  const requiredFields = [...new Set(game.requiredFields?.length ? game.requiredFields : [
    "playerId",
    ...(game.requiresServerId ? ["serverId"] : []),
  ])];
  const selectedCurrency = selectedPkg?.currency ?? "USD";
  const walletBalance = parseFloat(selectedCurrency === "SYP" ? wallet?.balanceSyp || "0" : wallet?.balance || "0");
  const packagePrice = selectedPkg ? parseFloat(selectedPkg.price) : 0;
  const hasEnoughBalance = walletBalance >= packagePrice;

  const handleOrder = () => {
    if (!selectedPkgId) {
      toast({ variant: "destructive", description: "اختر الباقة أولاً" });
      return;
    }
    const missingField = requiredFields.find((field) => {
      if (field === "playerId") return !playerId.trim();
      if (field === "serverId") return !serverId.trim();
      return !gameData[field]?.trim();
    });
    if (missingField) {
      const label = missingField === "playerId"
        ? game.playerIdLabel
        : missingField === "serverId"
          ? game.serverIdLabel
          : missingField;
      toast({ variant: "destructive", description: `أدخل ${label} أولاً` });
      return;
    }

    createOrder.mutate({
      data: {
        packageId: selectedPkgId,
        playerId: playerId.trim(),
        serverId: requiredFields.includes("serverId") ? serverId.trim() : undefined,
        productData: Object.keys(gameData).length ? gameData : undefined,
      }
    }, {
      onSuccess: (order) => {
        queryClient.invalidateQueries({ queryKey: getGetWalletQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
        toast({ title: "تم إنشاء الطلب بنجاح", description: "جاري التنفيذ" });
        setLocation(`/orders/${order.id}`);
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "فشل إنشاء الطلب", description: err?.data?.error || err?.message });
      }
    });
  };

  return (
    <div className="pb-20">
      {/* Game Header */}
      <div className="relative h-[300px] md:h-[400px] overflow-hidden">
        {game.imageUrl ? (
          <img src={game.imageUrl} alt={game.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-primary/30 to-accent/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        
        <div className="absolute bottom-0 w-full p-6 container mx-auto">
          <Button variant="ghost" className="mb-4 text-muted-foreground hover:text-white" onClick={() => setLocation("/#games")}>
            <ChevronRight className="w-4 h-4 ml-2" />
            عودة للألعاب
          </Button>
          <div className="flex items-center gap-4">
            <h1 className="text-4xl md:text-5xl font-black text-white">{game.name}</h1>
            <Badge variant="secondary" className="bg-primary/20 text-primary border-primary/30">شحن فوري</Badge>
          </div>
          {game.description && <p className="text-muted-foreground mt-2 max-w-2xl">{game.description}</p>}
        </div>
      </div>

      <div className="container mx-auto px-4 mt-8 grid md:grid-cols-3 gap-8">
        
        {/* Left Col: Packages */}
        <div className="md:col-span-2 space-y-6">
          {products && products.length > 0 && (
            <section className="rounded-xl border border-primary/20 bg-primary/[0.04] p-5">
              <div className="mb-4 flex items-center gap-2">
                <PackageIcon className="h-5 w-5 text-primary" />
                <div>
                  <h2 className="text-xl font-bold">منتجات الشحن</h2>
                  <p className="text-sm text-muted-foreground">اختر منتجاً وأكمل بياناته الخاصة</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {products.map((product) => (
                  <Card key={product.id} className="border-white/10 bg-card transition-colors hover:border-primary/60" data-testid={`card-game-product-${product.id}`}>
                    <CardContent className="flex items-center justify-between gap-3 p-4">
                      <div><h3 className="font-bold">{product.name}</h3><p className="mt-1 font-mono text-primary" dir="ltr">{product.price} {product.currency}</p></div>
                      <Button size="sm" onClick={() => setLocation(`/products/${product.id}`)} data-testid={`button-buy-product-${product.id}`}>شراء</Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center text-primary font-bold">1</span>
              اختر الباقة
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {activePackages.length === 0 ? (
                <div className="col-span-full p-8 text-center border border-white/10 rounded-xl bg-card">لا توجد باقات متاحة حالياً</div>
              ) : activePackages.map(pkg => (
                <Card 
                  key={pkg.id} 
                  className={`cursor-pointer transition-all duration-300 relative overflow-hidden ${
                    selectedPkgId === pkg.id 
                      ? 'border-primary ring-1 ring-primary bg-primary/10 glow-box' 
                      : 'border-white/10 bg-card hover:border-primary/50'
                  }`}
                  onClick={() => setSelectedPkgId(pkg.id)}
                >
                  {selectedPkgId === pkg.id && (
                    <div className="absolute top-0 right-0 w-12 h-12 overflow-hidden">
                      <div className="absolute top-0 right-0 w-16 h-4 bg-primary rotate-45 translate-x-4 -translate-y-2" />
                    </div>
                  )}
                  <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                    <Gem className={`w-8 h-8 ${selectedPkgId === pkg.id ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="font-bold text-lg">{pkg.amount}</div>
                    <div className="text-sm text-muted-foreground">{pkg.name}</div>
                    {/* Primary price */}
                    <div className="mt-2 text-xl font-mono text-primary font-bold" dir="ltr">
                      {pkg.currency === "USD"
                        ? `$${Number(pkg.price).toFixed(2)}`
                        : `${Number(pkg.price).toLocaleString()} ل.س`}
                    </div>
                    {/* Secondary price in the other currency */}
                    {settings && (
                      <div className="text-xs text-muted-foreground font-mono" dir="ltr">
                        {pkg.currency === "USD"
                          ? (() => {
                              const syp = (pkg as any).priceSyp ?? Math.round(Number(pkg.price) * settings.exchangeRate);
                              return `${Number(syp).toLocaleString()} ل.س`;
                            })()
                          : (() => {
                              const usd = (pkg as any).priceUsd ?? (Number(pkg.price) / settings.exchangeRate).toFixed(2);
                              return `$${Number(usd).toFixed(2)}`;
                            })()
                        }
                      </div>
                    )}
                    {pkg.originalPrice && (
                      <div className="text-xs text-muted-foreground line-through" dir="ltr">
                        {pkg.currency === "USD" ? `$${Number(pkg.originalPrice).toFixed(2)}` : `${Number(pkg.originalPrice).toLocaleString()} ل.س`}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-white/10">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center text-primary font-bold">2</span>
              بيانات اللاعب
            </h2>
            <div className="grid gap-4 max-w-md">
              {requiredFields.includes("playerId") && <div className="space-y-2">
                <Label htmlFor="playerId">{game.playerIdLabel}</Label>
                <Input 
                  id="playerId" 
                  value={playerId} 
                  onChange={e => setPlayerId(e.target.value)} 
                  placeholder={`أدخل ${game.playerIdLabel}`}
                  className="h-12 font-mono text-left" 
                  dir="ltr"
                />
              </div>}
              {requiredFields.includes("serverId") && (
                <div className="space-y-2">
                  <Label htmlFor="serverId">{game.serverIdLabel}</Label>
                  <Input 
                    id="serverId" 
                    value={serverId} 
                    onChange={e => setServerId(e.target.value)} 
                    placeholder={`أدخل ${game.serverIdLabel}`}
                    className="h-12 font-mono text-left"
                    dir="ltr"
                  />
                </div>
              )}
              {requiredFields.filter((field) => !["playerId", "serverId"].includes(field)).map((field) => (
                <div className="space-y-2" key={field}>
                  <Label htmlFor={`game-field-${field}`}>{field}</Label>
                  <Input
                    id={`game-field-${field}`}
                    value={gameData[field] || ""}
                    onChange={(event) => setGameData((current) => ({ ...current, [field]: event.target.value }))}
                    placeholder={`أدخل ${field}`}
                    className="h-12 font-mono text-left"
                    dir="ltr"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Checkout Summary */}
        <div className="md:col-span-1">
          <Card className="sticky top-24 border-white/10 bg-card/80 backdrop-blur">
            <CardContent className="p-6">
              <h3 className="font-bold text-lg mb-4">ملخص الطلب</h3>
              
              <div className="space-y-3 mb-6 divide-y divide-white/5">
                <div className="flex justify-between pb-3">
                  <span className="text-muted-foreground">اللعبة</span>
                  <span className="font-medium">{game.name}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-muted-foreground">الباقة</span>
                  <span className="font-medium">{selectedPkg ? selectedPkg.name : '-'}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-muted-foreground">القيمة</span>
                  <span className="font-mono text-lg text-primary font-bold" dir="ltr">
                     {selectedPkg ? `${selectedPkg.price} ${selectedPkg.currency}` : '0.00 USD'}
                  </span>
                </div>
              </div>

              {selectedPkg && (
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-muted-foreground">رصيد محفظتك</span>
                    <span className="font-mono text-sm" dir="ltr">{walletBalance} {selectedCurrency}</span>
                  </div>
                  {!hasEnoughBalance && (
                    <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive py-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle className="text-sm font-bold">رصيد غير كافٍ</AlertTitle>
                      <AlertDescription className="text-xs mt-1">
                        الرجاء شحن محفظتك لإتمام الطلب.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {selectedPkg && !hasEnoughBalance ? (
                <Button className="w-full h-12" onClick={() => setLocation("/wallet")}>
                  إيداع رصيد
                </Button>
              ) : (
                <Button 
                  className="w-full h-12 text-lg bg-primary text-primary-foreground hover:bg-primary/90 glow-box-hover" 
                  disabled={!selectedPkg || createOrder.isPending}
                  onClick={handleOrder}
                >
                  {createOrder.isPending && <Loader2 className="w-5 h-5 ml-2 animate-spin" />}
                  تأكيد الشحن
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
