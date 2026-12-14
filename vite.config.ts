import { defineConfig } from 'vite';

// GitHub Pages(…/guitar-lvup/)에서도 소리 파일 경로가 맞도록 상대 경로로 빌드
export default defineConfig({ base: './' });
