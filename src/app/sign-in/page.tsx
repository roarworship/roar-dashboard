/* eslint-disable @next/next/no-img-element */
import SignInForm from "./form";

const MSG: Record<string, string> = {
  expired: "That setup link has expired. Ask an admin to send a new one.",
  used: "That setup link has already been used. Sign in below.",
  error: "Something went wrong with that link. Ask an admin to send a new one.",
};

export default async function SignIn({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  return (
    <div className="sign">
      <div className="box">
        <img src="/img/logo-light.png" alt="ROAR" />
        {link && MSG[link] && <p className="sub">{MSG[link]}</p>}
        <SignInForm />
      </div>
    </div>
  );
}
