import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sparkles, ArrowLeft, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
}

const Quiz = () => {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<boolean[]>([]);

  useEffect(() => {
    loadQuestions();
  }, [deckId]);

  const loadQuestions = async () => {
    if (!deckId) return;

    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .eq("deck_id", deckId);

    if (error) {
      console.error("Error loading questions:", error);
      toast.error("Failed to load quiz");
      navigate("/dashboard");
    } else if (data) {
      const formattedQuestions = data.map(q => ({
        ...q,
        options: q.options as unknown as string[]
      }));
      setQuestions(formattedQuestions);
      setAnsweredQuestions(new Array(data.length).fill(false));
      setLoading(false);
    }
  };

  const handleAnswer = (answer: string) => {
    if (answeredQuestions[currentIndex]) return;
    
    setSelectedAnswer(answer);
    const isCorrect = answer === questions[currentIndex].correct_answer;
    
    if (isCorrect) {
      setScore(score + 1);
    }

    const newAnswered = [...answeredQuestions];
    newAnswered[currentIndex] = true;
    setAnsweredQuestions(newAnswered);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedAnswer(null);
      } else {
        saveResults(isCorrect ? score + 1 : score);
        setShowResult(true);
      }
    }, 1500);
  };

  const saveResults = async (finalScore: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !deckId) return;

    await supabase.from("quiz_results").insert({
      user_id: user.id,
      deck_id: deckId,
      score: finalScore,
      total_questions: questions.length,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (showResult) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full">
          <CardContent className="pt-12 pb-8 text-center">
            <div className={`w-32 h-32 rounded-full mx-auto mb-6 flex items-center justify-center ${
              percentage >= 70 ? 'bg-green-500/20' : 'bg-orange-500/20'
            }`}>
              <span className="text-5xl font-bold">
                {percentage}%
              </span>
            </div>
            <h2 className="text-3xl font-bold mb-2">Quiz Complete!</h2>
            <p className="text-xl text-muted-foreground mb-8">
              You scored {score} out of {questions.length}
            </p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate("/dashboard")}>
                Back to Dashboard
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  setCurrentIndex(0);
                  setScore(0);
                  setShowResult(false);
                  setAnsweredQuestions(new Array(questions.length).fill(false));
                }}
              >
                Retry Quiz
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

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
              Kuizmo
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-muted-foreground">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-sm font-medium">
              Score: {score}/{currentIndex + (answeredQuestions[currentIndex] ? 1 : 0)}
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Card className="mb-6">
          <CardContent className="pt-8">
            <h2 className="text-2xl font-semibold mb-8">{currentQuestion.question}</h2>
            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedAnswer === option;
                const isCorrect = option === currentQuestion.correct_answer;
                const showAnswer = answeredQuestions[currentIndex];

                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(option)}
                    disabled={answeredQuestions[currentIndex]}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      showAnswer && isCorrect
                        ? 'border-green-500 bg-green-500/10'
                        : showAnswer && isSelected && !isCorrect
                        ? 'border-red-500 bg-red-500/10'
                        : isSelected
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{option}</span>
                      {showAnswer && isCorrect && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {showAnswer && isSelected && !isCorrect && (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {answeredQuestions[currentIndex] && currentQuestion.explanation && (
              <div className="mt-6 p-4 rounded-lg bg-muted">
                <p className="text-sm font-medium mb-1">Explanation:</p>
                <p className="text-sm text-muted-foreground">{currentQuestion.explanation}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Quiz;
