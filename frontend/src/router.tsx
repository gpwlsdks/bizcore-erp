import { createBrowserRouter } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';

/**
 * 모든 주소를 MainLayout 이 받아서 탭으로 연다.
 * 경로별 화면은 layouts/pages.tsx 에 등록한다.
 */
export const router = createBrowserRouter([{ path: '/*', element: <MainLayout /> }]);
