import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        // ApexCharts em arquivo próprio: muda raramente, então continua no
        // cache do navegador quando só o código do app muda.
        // O Vue precisa de pacote próprio: senão vai junto com os gráficos
        // (vue3-apexcharts depende dele) e o login baixaria tudo.
        manualChunks: {
          vue: ["vue", "vue-router"],
          charts: ["apexcharts", "vue3-apexcharts"],
        },
      },
    },
    // O pacote de gráficos sozinho passa de 500 kB; já é carregado só no
    // dashboard, então o aviso padrão não ajuda.
    chunkSizeWarningLimit: 600,
  },
});
