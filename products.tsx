import { useState } from "react";
import {
  getGetAdminProductsQueryKey,
  useCreateProduct,
  useDeleteProduct,
  useGetAdminProducts,
  useGetGames,
  useUpdateProduct,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit3, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { AdminLayout } from "./layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

type ProductForm = { gameId: string; name: string; price: string; currency: "USD" | "SYP"; isActive: boolean; requiredFields: string };
const emptyForm: ProductForm = { gameId: "", name: "", price: "", currency: "USD", isActive: true, requiredFields: "" };

export default function AdminProducts() {
  const { data: products, isLoading } = useGetAdminProducts();
  const { data: games } = useGetGames();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: filteredProducts, isLoading: isSearchLoading } = useGetAdminProducts(
    search.trim() ? { search: search.trim() } : undefined,
  );

  const resetForm = () => { setForm(emptyForm); setEditingId(null); setIsFormOpen(false); };
  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({ gameId: String(product.gameId), name: product.name, price: String(product.price), currency: product.currency, isActive: product.isActive, requiredFields: product.requiredFields.join(", ") });
    setIsFormOpen(true);
  };
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetAdminProductsQueryKey() });
  const handleSubmit = () => {
    const requiredFields = form.requiredFields.split(",").map((field) => field.trim()).filter(Boolean);
    if (!form.gameId || !form.name.trim() || !form.price || Number(form.price) < 0) {
      toast({ variant: "destructive", description: "أكمل اسم المنتج واللعبة والسعر بشكل صحيح" });
      return;
    }
    const data = { gameId: Number(form.gameId), name: form.name.trim(), price: Number(form.price), currency: form.currency, isActive: form.isActive, requiredFields };
    const options = { onSuccess: () => { invalidate(); resetForm(); toast({ title: editingId ? "تم تحديث المنتج" : "تم إنشاء المنتج" }); }, onError: () => toast({ variant: "destructive", description: "تعذر حفظ المنتج" }) };
    if (editingId) updateProduct.mutate({ productId: editingId, data }, options);
    else createProduct.mutate({ data }, options);
  };
  const handleDelete = (product: Product) => {
    if (!window.confirm(`حذف المنتج «${product.name}»؟`)) return;
    deleteProduct.mutate({ productId: product.id }, { onSuccess: () => { invalidate(); toast({ title: "تم حذف المنتج" }); }, onError: () => toast({ variant: "destructive", description: "تعذر حذف المنتج" }) });
  };
  const isSaving = createProduct.isPending || updateProduct.isPending;

  return (
    <AdminLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><h1 className="text-3xl font-black">إدارة المنتجات</h1><p className="mt-2 text-muted-foreground">منتجات الشحن التي تظهر للاعبين داخل كل لعبة.</p></div>
        <Button onClick={() => { setForm(emptyForm); setEditingId(null); setIsFormOpen((value) => !value); }} data-testid="button-add-product"><Plus className="ml-2 h-4 w-4" /> إضافة منتج</Button>
      </div>
      <div className="mb-6 flex items-center gap-2 rounded-xl border border-white/10 bg-card p-3">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث باسم المنتج أو اللعبة أو العملة..." className="border-0 bg-transparent shadow-none focus-visible:ring-0" />
      </div>

      {isFormOpen && (
        <Card className="mb-8 border-primary/30">
          <CardHeader><CardTitle>{editingId ? "تعديل المنتج" : "منتج جديد"}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>اللعبة</Label><Select value={form.gameId} onValueChange={(value) => setForm({ ...form, gameId: value })}><SelectTrigger data-testid="select-product-game"><SelectValue placeholder="اختر اللعبة" /></SelectTrigger><SelectContent>{games?.map((game) => <SelectItem key={game.id} value={String(game.id)}>{game.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label htmlFor="product-name">اسم المنتج</Label><Input id="product-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} data-testid="input-admin-product-name" /></div>
            <div className="space-y-2"><Label htmlFor="product-price">السعر</Label><Input id="product-price" type="number" min="0" step="any" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} dir="ltr" data-testid="input-admin-product-price" /></div>
            <div className="space-y-2"><Label>العملة</Label><Select value={form.currency} onValueChange={(value: "USD" | "SYP") => setForm({ ...form, currency: value })}><SelectTrigger data-testid="select-product-currency"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="USD">USD — دولار أمريكي</SelectItem><SelectItem value="SYP">SYP — ليرة سورية</SelectItem></SelectContent></Select></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="required-fields">حقول الشحن المطلوبة</Label><Input id="required-fields" value={form.requiredFields} onChange={(event) => setForm({ ...form, requiredFields: event.target.value })} placeholder="مثال: البريد الإلكتروني، رقم الطلب" data-testid="input-admin-product-fields" /><p className="text-xs text-muted-foreground">اكتب أسماء الحقول مفصولة بفواصل.</p></div>
            <div className="flex items-center gap-3 md:col-span-2"><Switch id="product-active" checked={form.isActive} onCheckedChange={(checked) => setForm({ ...form, isActive: checked })} data-testid="switch-product-active" /><Label htmlFor="product-active">المنتج نشط</Label></div>
            <div className="flex gap-3 md:col-span-2"><Button onClick={handleSubmit} disabled={isSaving} data-testid="button-save-product">{isSaving && <Loader2 className="ml-2 h-4 w-4 animate-spin" />} حفظ المنتج</Button><Button variant="outline" onClick={resetForm} data-testid="button-cancel-product">إلغاء</Button></div>
          </CardContent>
        </Card>
      )}

      <Card className="border-white/10">
        <CardContent className="p-0">
          {isLoading || isSearchLoading ? <div className="flex justify-center p-12"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : !(search ? filteredProducts : products)?.length ? <div className="p-12 text-center text-muted-foreground">لا توجد منتجات مطابقة.</div> : (
            <div className="divide-y divide-white/10">
              {(search ? filteredProducts : products)?.map((product) => <div key={product.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between" data-testid={`row-admin-product-${product.id}`}>
                <div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{product.name}</h3><Badge variant={product.isActive ? "default" : "secondary"}>{product.isActive ? "نشط" : "معطل"}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{product.gameName} · {product.requiredFields.length ? product.requiredFields.join("، ") : "لا توجد حقول إضافية"}</p></div>
                <div className="flex items-center gap-5"><span className="font-mono font-bold text-primary" dir="ltr">{product.price} {product.currency}</span><Button variant="ghost" size="icon" onClick={() => openEdit(product)} data-testid={`button-edit-product-${product.id}`}><Edit3 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(product)} disabled={deleteProduct.isPending} data-testid={`button-delete-product-${product.id}`}><Trash2 className="h-4 w-4" /></Button></div>
              </div>)}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}