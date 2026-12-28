import { Patrick_Hand } from "next/font/google";
import "@/styles/globals.css";

const chalk = Patrick_Hand({ weight: "400", subsets: ["latin"] });

export default function MyApp({ Component, pageProps }) {
  return (
    <div style={{ "--font-chalk": chalk.style.fontFamily }}>
      <Component {...pageProps} />
    </div>
  );
}
