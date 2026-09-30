import { useEffect } from 'react';
import ComparePage from './components/ComparePage';
import FavoritesPage from './components/FavoritesPage';
import Header from './components/Header';
import Home from './components/Home';
import ProfilePage from './components/ProfilePage';
import { SessionProvider } from './context/SessionProvider';
import { useRoute } from './lib/route';

function Pages() {
  const route = useRoute();

  useEffect(() => {
    if (route.view === 'home') document.title = 'GitHub Explorer · Explore any GitHub developer';
  }, [route.view]);

  switch (route.view) {
    case 'profile':
      return <ProfilePage key={route.user!.toLowerCase()} route={route} />;
    case 'compare':
      return <ComparePage route={route} />;
    case 'favorites':
      return <FavoritesPage />;
    default:
      return <Home />;
  }
}

export default function App() {
  return (
    <SessionProvider>
      <div className="app">
        <Header />
        <Pages />
        <footer className="footer">
          Built by{' '}
          <a href="https://portfolio-coral-nu-78.vercel.app" target="_blank" rel="noreferrer">
            Nahid Husain Doi
          </a>{' '}
          · Data from the public GitHub API · Not affiliated with GitHub
        </footer>
      </div>
    </SessionProvider>
  );
}
