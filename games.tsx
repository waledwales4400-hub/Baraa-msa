import { useState } from "react";
import {
  getGetAdminGamesQueryKey,
  getGetGamesQueryKey,
  useCreateGame,
  useDeleteGame,
  useGetAdminGames,
  useUpdateGame,
} from "@workspace/api-client-react";
import type { Game, GameInput, GameUpdate } from "@workspace/api-client-react";
import { AdminLayout } from "./layout";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Package } from "lucide-react";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

type GameForm = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  playerIdLabel: string;
  serverIdLabel: string;
  requiredFields: string;
  isActive: boolean;
};

const emptyForm: GameForm = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  playerIdLabel: "معرف اللاعب",
  serverIdLabel: "",
  requiredFields: "playerId",
  isActive: true,
};

function formFromGame(game: Game): GameForm {
  return {
    name: game.name,
    slug: game.slug,
    description: game.description ?? "",
    imageUrl: game.imageUrl ?? "",
    playerIdLabel: game.playerIdLabel ?? "معرف اللاعب",
    serverIdLabel: game.serverIdLabel ?? "",
    requiredFields: (game.requiredFields?.length ? game.requiredFields : ["playerId"]).join(", "),
    isActive: game.isActive,
  };
}

export default function AdminGames() {
  const { data: games, isLoading } = useGetAdminGames();
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState<GameForm>(emptyForm);
  const createGame = useCreateGame();
  const updateGame = useUpdateGame();
  const deleteGame = useDeleteGame();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const openCreate = () => {
    setEditingGame(null);
    setForm(emptyForm);
    setIsDialogOpen(true);
  };

  const openEdit = (game: Game) => {
    setEditingGame(game);
    setForm(formFromGame(game));
    setIsDialogOpen(true);
  };

  const invalidateGames = () => {
    queryClient.invalidateQueries({ queryKey: getGetAdminGamesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetGamesQueryKey() });
  };

  const parseFields = () => {
    const fields = form.requiredFields
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean);
    return [...new Set(fields.includes("playerId") ? fields : ["playerId", ...fields])];
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const requiredFields = parseFields();
    const isServerRequired = requiredFields.includes("serverId");
    const base = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      playerIdLabel: form.playerIdLabel.trim() || "معرف اللاعب",
      serverIdLabel: form.serverIdLabel.trim() || undefined,
      requiresServerId: isServerRequired,
      requiredFields,
    };

    if (!base.name || !base.slug) {
      toast({ variant: "destructive", description: "أدخل اسم اللعبة والمعرف اللطيف" });
      return;
    }

    if (editingGame) {
      const data: GameUpdate = { ...base, isActive: form.isActive };
      updateGame.mutate({ gameId: editingGame.id, data }, {
        onSuccess: () => {
          invalidateGames();
          setIsDialogOpen(false);
          toast({ title: "تم تحديث اللعبة" });
        },
        onError: () => toast({ variant: "destructive", description: "تعذر تحديث اللعبة" }),
      });
    } else {
      const data: GameInput = base;
      createGame.mutate({ data }, {
        onSuccess: () => {
          invalidateGames();
          setIsDialogOpen(false);
          toast({ title: "تمت إضافة اللعبة" });
        },
        onError: () => toast({ variant: "destructive", description: "تعذر إضافة اللعبة" }),
      });
    }
  };

  const toggleActive = (game: Game) => {
    updateGame.mutate({
      gameId: game.id,
      data: { isActive: !game.isActive },
    }, {
      onSuccess: () => {
        invalidateGames();
        toast({ title: game.isActive ? "تم تعطيل اللعبة" : "تم تفعيل اللعبة" });
      },
      onError: () => toast({ variant: "destructive", description: "تعذر تحديث حالة اللعبة" }),
    });
  };

  const remove = (game: Game) => {
    if (!window.confirm(`هل أنت متأكد من حذف لعبة «${game.name}»؟`)) return;
    deleteGame.mutate({ gameId: game.id }, {
      onSuccess: () => {
        invalidateGames();
        toast({ title: "تم حذف اللعبة" });
      },
      onError: () => toast({ variant: "destructive", description: "تعذر حذف اللعبة؛ قد تكون مرتبطة ببيانات أخرى" }),
    });
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">إدارة الألعاب</h1>
          <p className="text-muted-foreground">أضف وعدل الألعاب المتاحة في المنصة</p>
        </div>
        <Button className="bg-primary text-primary-foreground" onClick={openCreate}>
          <Plus className="w-4 h-4 ml-2" /> إضافة لعبة
        </Button>
      </div>

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow className="border-white/10">
              <TableHead className="text-right">صورة</TableHead>
              <TableHead className="text-right">الاسم</TableHead>
              <TableHead className="text-right">المعرف (ID)</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-right">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
            ) : !games?.length ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">لا توجد ألعاب</TableCell></TableRow>
            ) : games.map(game => (
              <TableRow key={game.id} className="border-white/5 hover:bg-white/[0.02]">
                <TableCell>
                  <div className="w-12 h-12 rounded bg-secondary overflow-hidden">
                    {game.imageUrl && <img src={game.imageUrl} alt={game.name} className="w-full h-full object-cover" />}
                  </div>
                </TableCell>
                <TableCell className="font-bold">{game.name}</TableCell>
                <TableCell>{game.playerIdLabel}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded text-xs ${game.isActive ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                    {game.isActive ? 'نشط' : 'معطل'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/packages/${game.id}`}>
                      <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 hover:bg-primary/10">
                        <Package className="w-4 h-4 ml-1" /> الباقات
                      </Button>
                    </Link>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-white" onClick={() => openEdit(game)} aria-label={`تعديل ${game.name}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => remove(game)} aria-label={`حذف ${game.name}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => toggleActive(game)} disabled={updateGame.isPending}>
                      {game.isActive ? "تعطيل" : "تفعيل"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent dir="rtl" className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingGame ? "تعديل اللعبة" : "إضافة لعبة جديدة"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="game-name">اسم اللعبة</Label>
                <Input id="game-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="game-slug">المعرف اللطيف</Label>
                <Input id="game-slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} dir="ltr" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="game-description">الوصف</Label>
              <Textarea id="game-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="game-image">رابط الصورة</Label>
              <Input id="game-image" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} dir="ltr" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="game-player-label">اسم حقل اللاعب</Label>
                <Input id="game-player-label" value={form.playerIdLabel} onChange={(event) => setForm({ ...form, playerIdLabel: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="game-server-label">اسم حقل السيرفر</Label>
                <Input id="game-server-label" value={form.serverIdLabel} onChange={(event) => setForm({ ...form, serverIdLabel: event.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="game-required-fields">الحقول المطلوبة</Label>
              <Input id="game-required-fields" value={form.requiredFields} onChange={(event) => setForm({ ...form, requiredFields: event.target.value })} dir="ltr" placeholder="playerId, serverId" />
              <p className="text-xs text-muted-foreground">افصل بين أسماء الحقول بفاصلة. سيُضاف playerId تلقائياً إن لم تكتبه.</p>
            </div>
            {editingGame && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.isActive} onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })} />
                اللعبة نشطة ومتاحة للمستخدمين
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>إلغاء</Button>
              <Button type="submit" disabled={createGame.isPending || updateGame.isPending}>
                {editingGame ? "حفظ التعديلات" : "إضافة اللعبة"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
