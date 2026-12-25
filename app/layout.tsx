import "@fontsource/fredoka/latin-600.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-800.css";
import "./style.css";

export const metadata = { title: "Kal Se Pakka · Squats with Mummy", description: "One hands-free set of 12 squats with a Hindi-speaking coach who counts your reps, roasts your excuses and listens when you need to stop." };

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
