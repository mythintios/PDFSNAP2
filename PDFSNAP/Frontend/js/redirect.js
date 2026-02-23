export function maybeStoreRedirectUrl() {
  const user = JSON.parse(localStorage.getItem('currentUser') || 'null');
  const path = window.location.pathname;
  
  const isLoginOrRegister = path.includes('/login/');
  const isDashboard = path.includes('/dashboard/');
  
  // If we're on the login page, don't overwrite any existing redirect URL
  if (isLoginOrRegister) {
    const existingRedirect = localStorage.getItem('redirectTo');
    console.log('On login page, existing redirect:', existingRedirect);
    return;
  }
  
  // Only store redirect if:
  // 1. User is not logged in
  // 2. Not on login/register pages
  // 3. Not on dashboard
  // 4. Not on the home page
  if (!user && !isLoginOrRegister && !isDashboard && path !== '/') {
    // Store the full URL including query parameters and hash
    const fullUrl = window.location.pathname + window.location.search + window.location.hash;
    console.log('Storing redirect URL:', fullUrl);
    localStorage.setItem('redirectTo', fullUrl);
  } else {
    console.log('Not storing redirect URL. Current state:', {
      isLoggedIn: !!user,
      isLoginPage: isLoginOrRegister,
      isDashboard: isDashboard,
      path: path
    });
  }
} 









