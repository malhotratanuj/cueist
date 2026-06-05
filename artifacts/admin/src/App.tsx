import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { isAuthenticated } from "@/lib/auth";
import { LoginPage } from "@/pages/LoginPage";
import { Layout } from "@/components/Layout";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { MindMapPage } from "@/pages/MindMapPage";
import { ConceptCardsPage } from "@/pages/ConceptCardsPage";
import { McqsPage } from "@/pages/McqsPage";
import { AIGeneratePage } from "@/pages/AIGeneratePage";
import { BadgesPage } from "@/pages/BadgesPage";
import { ResourcesPage } from "@/pages/ResourcesPage";
import { UsersPage } from "@/pages/UsersPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function AdminApp() {
  const [authed, setAuthed] = useState(isAuthenticated());

  if (!authed) {
    return <LoginPage onLogin={() => setAuthed(true)} />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/products" component={ProductsPage} />
        <Route path="/mindmap" component={MindMapPage} />
        <Route path="/concept-cards" component={ConceptCardsPage} />
        <Route path="/mcqs" component={McqsPage} />
        <Route path="/ai-generate" component={AIGeneratePage} />
        <Route path="/badges" component={BadgesPage} />
        <Route path="/resources" component={ResourcesPage} />
        <Route path="/users" component={UsersPage} />
        <Route>
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">Page not found</div>
        </Route>
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AdminApp />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
