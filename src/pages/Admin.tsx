import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, ArrowLeft, Trash2, Users, BookOpen } from "lucide-react";
import { toast } from "sonner";

interface Deck {
  id: string;
  title: string;
  subject: string;
  user_id: string;
}

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [allDecks, setAllDecks] = useState<Deck[]>([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalDecks: 0, totalQuestions: 0 });

  useEffect(() => {
    checkAdminAndLoad();
  }, []);

  const checkAdminAndLoad = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (!roleData) {
      toast.error("Access denied");
      navigate("/dashboard");
      return;
    }

    await loadAdminData();
    setLoading(false);
  };

  const loadAdminData = async () => {
    // Load all decks
    const { data: decks } = await supabase
      .from("decks")
      .select("*")
      .order("created_at", { ascending: false });

    setAllDecks(decks || []);

    // Get stats
    const { count: deckCount } = await supabase
      .from("decks")
      .select("*", { count: "exact", head: true });

    const { count: questionCount } = await supabase
      .from("questions")
      .select("*", { count: "exact", head: true });

    setStats({
      totalUsers: 0, // Would need auth.users access
      totalDecks: deckCount || 0,
      totalQuestions: questionCount || 0
    });
  };

  const handleDeleteDeck = async (deckId: string) => {
    if (!confirm("Are you sure you want to delete this deck?")) return;

    const { error } = await supabase
      .from("decks")
      .delete()
      .eq("id", deckId);

    if (error) {
      toast.error("Failed to delete deck");
    } else {
      toast.success("Deck deleted");
      loadAdminData();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Kuizmo Admin
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">Admin Panel</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Decks</CardTitle>
              <BookOpen className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalDecks}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
              <Sparkles className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalQuestions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">-</div>
              <p className="text-xs text-muted-foreground">Auth data not accessible</p>
            </CardContent>
          </Card>
        </div>

        {/* All Decks */}
        <Card>
          <CardHeader>
            <CardTitle>All Decks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {allDecks.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No decks yet</p>
              ) : (
                allDecks.map((deck) => (
                  <div
                    key={deck.id}
                    className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <h3 className="font-semibold">{deck.title}</h3>
                      <p className="text-sm text-muted-foreground">{deck.subject}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteDeck(deck.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Admin;
