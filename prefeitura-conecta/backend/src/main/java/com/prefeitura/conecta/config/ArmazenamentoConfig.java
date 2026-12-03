package com.prefeitura.conecta.config;
import com.prefeitura.conecta.shared.armazenamento.ArmazenamentoLocal;
import com.prefeitura.conecta.shared.armazenamento.ArmazenamentoService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.nio.file.Path;
/**
 * Escolhe onde as fotos são guardadas. MVP: pasta local (UPLOADS_DIR).
 * Para usar MinIO/S3 no futuro, crie outra implementação de ArmazenamentoService e devolva-a aqui.
 */
@Configuration
public class ArmazenamentoConfig {
 @Bean ArmazenamentoService armazenamentoService(@Value("${app.uploads.dir}") String pasta){
  return new ArmazenamentoLocal(Path.of(pasta));
 }
}
