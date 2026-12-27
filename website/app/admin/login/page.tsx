import { AForm } from "@/components/admin-form";
import { Logo } from "@/components/bits";
import { signIn } from "../actions";
export default function Login() {
  return <main className="login"><Logo size={56} /><h1>دخول الإدارة</h1><AForm action={signIn} button="دخول"><label>البريد الإلكتروني<input name="email" type="email" required autoComplete="username" dir="ltr" /></label><label>كلمة المرور<input name="password" type="password" required autoComplete="current-password" dir="ltr" /></label></AForm></main>;
}
