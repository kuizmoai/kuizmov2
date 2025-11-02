import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Plus, LogOut, Book, Settings, Shield } from "lucide-react";
import { toast } from "sonner";

interface Deck {
  id: string;
  title: string;
  subject: string;
  description: string;
  color: string;
  created_at: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check authentication and load data
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
        await loadDecks(session.user.id);
        await checkAdminStatus(session.user.id);
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
        loadDecks(session.user.id);
        checkAdminStatus(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadDecks = async (userId: string) => {
    const { data, error } = await supabase
      .from("decks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading decks:", error);
      toast.error("Failed to load decks");
    } else {
      setDecks(data || []);
    }
  };

  const checkAdminStatus = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .single();
    
    setIsAdmin(!!data);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/");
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
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Kuizmo
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button variant="ghost" onClick={() => navigate("/admin")}>
                <Shield className="w-5 h-5 mr-2" />
                Admin
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">My Decks</h1>
          <p className="text-muted-foreground">Create and manage your quiz decks</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Create New Deck Card */}
          <Card 
            className="border-dashed border-2 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group"
            onClick={() => navigate("/create-deck")}
          >
            <CardContent className="flex flex-col items-center justify-center h-48 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Plus className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-semibold text-lg">Create New Deck</h3>
              <p className="text-sm text-muted-foreground">Start a new quiz deck</p>
            </CardContent>
          </Card>

          {/* Real Decks from Database */}
          {decks.length === 0 && !loading && (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Book className="w-16 h-16 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No decks yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first quiz deck to get started!
                </p>
                <Button onClick={() => navigate("/create-deck")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Deck
                </Button>
              </CardContent>
            </Card>
          )}
          
          {decks.map((deck, idx) => {
            const colorMap: Record<string, string> = {
              blue: "from-blue-500/20 to-cyan-500/20",
              pink: "from-pink-500/20 to-red-500/20",
              orange: "from-orange-500/20 to-yellow-500/20",
              green: "from-green-500/20 to-emerald-500/20",
              purple: "from-purple-500/20 to-pink-500/20"
            };
            
            return (
              <Card key={deck.id} className="hover:shadow-elevated transition-all cursor-pointer">
                <CardHeader className={`pb-4 rounded-t-lg bg-gradient-to-br ${colorMap[deck.color] || colorMap.blue}`}>
                  <CardTitle className="flex items-center gap-2">
                    <Book className="w-5 h-5" />
                    {deck.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground mb-1">{deck.subject}</p>
                  {deck.description && (
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                      {deck.description}
                    </p>
                  )}
                  <Button 
                    size="sm" 
                    className="w-full" 
                    onClick={() => navigate(`/quiz/${deck.id}`)}
                  >
                    Start Quiz
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
