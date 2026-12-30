import { RedirectIfSignedIn } from './redirect-if-signed-in';

export default function AuthPagesLayout({ children }: LayoutProps<'/'>) {
  return <RedirectIfSignedIn>{children}</RedirectIfSignedIn>;
}
