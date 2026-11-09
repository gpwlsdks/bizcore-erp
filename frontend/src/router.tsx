import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from './auth/AuthContext';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';

/**
 * /login 외의 모든 주소는 로그인이 필요하고, MainLayout 이 받아서 탭으로 연다.
 * 경로별 화면은 layouts/pages.tsx 에 등록한다.
 */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/*',
    element: (
      <RequireAuth>
        <MainLayout />
      </RequireAuth>
    ),
  },
]);
