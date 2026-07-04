import { motion } from "framer-motion";

const PageTransition = ({ children, className = "" }) => (
  <motion.main
    initial={{ opacity: 0, y: 12, scale: 0.995 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -8, scale: 0.998 }}
    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.main>
);

export default PageTransition;
