import { Copy, KeyRound, LockKeyhole } from "lucide-react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  operationApiEndpoints,
  operationApiErrors,
} from "./operation-api-endpoints";

interface Props {
  workspaceId: string;
  onCopy: (value: string) => void;
}

export function OperationApiDocumentation({ workspaceId, onCopy }: Props) {
  const base = `${api.defaults.baseURL ?? ""}/integrations/operation/v1/workspaces/${workspaceId}`;

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Referência da API</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Expanda uma rota para consultar parâmetros, exemplos e regras.
          </p>
        </div>
        <span className="rounded-md border px-2.5 py-1 text-xs font-medium text-muted-foreground">
          v1 · Somente leitura
        </span>
      </div>

      <div className="rounded-lg border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2 font-medium">
            <KeyRound className="h-4 w-4" />
            X-API-Key
          </span>
          <span className="text-muted-foreground">
            60 chamadas / 60 segundos · cota por workspace
          </span>
        </div>
        <details className="mt-3 text-sm">
          <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Autenticação e limites
          </summary>
          <div className="mt-3 space-y-2 text-muted-foreground">
            <p>
              Envie{" "}
              <code className="text-foreground">
                X-API-Key: &lt;chave do workspace&gt;
              </code>{" "}
              em todas as chamadas. Crie uma chave na aba Chaves; o segredo
              completo só aparece na criação.
            </p>
            <p>
              As três rotas e todas as chaves compartilham uma janela móvel de
              60 segundos por workspace.
            </p>
            <p>
              Acompanhe <code>X-RateLimit-Limit</code>,{" "}
              <code>X-RateLimit-Remaining</code> e{" "}
              <code>X-RateLimit-Reset</code>. Em 429, aguarde os segundos
              inteiros de <code>Retry-After</code> e repita a consulta,
              preservando o cursor quando houver.
            </p>
          </div>
        </details>
      </div>

      <CodeBlock
        label="URL base deste workspace"
        value={base}
        onCopy={onCopy}
      />

      <Accordion type="single" collapsible className="space-y-3">
        {operationApiEndpoints.map((endpoint) => {
          const url = base + endpoint.path;
          const curl = `curl "${url}${endpoint.query}" \
  -H "X-API-Key: <chave do workspace>"`;

          return (
            <AccordionItem
              key={endpoint.id}
              value={endpoint.id}
              className="overflow-hidden rounded-lg border border-sky-500/30 bg-sky-500/5"
            >
              <AccordionTrigger className="gap-3 px-4 py-3 text-left hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                <span className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                  <span className="rounded bg-sky-700 px-2.5 py-1 text-xs font-bold text-white">
                    GET
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-4">
                    <code className="break-all text-sm font-semibold">
                      {endpoint.path}
                    </code>
                    <span className="text-sm font-normal text-muted-foreground">
                      {endpoint.title}
                    </span>
                  </span>
                  <LockKeyhole
                    className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block"
                    aria-hidden="true"
                  />
                </span>
              </AccordionTrigger>
              <AccordionContent className="border-t bg-background px-4 pb-4 pt-4">
                <p className="mb-4 text-sm text-muted-foreground">
                  {endpoint.description}
                </p>
                <Tabs defaultValue="parameters" className="min-w-0">
                  <TabsList
                    className="grid h-auto w-full grid-cols-2 sm:w-fit sm:grid-cols-4"
                    aria-label={`Detalhes de ${endpoint.path}`}
                  >
                    <TabsTrigger value="parameters">Parâmetros</TabsTrigger>
                    <TabsTrigger value="request">Requisição</TabsTrigger>
                    <TabsTrigger value="response">Resposta 200</TabsTrigger>
                    <TabsTrigger value="notes">Regras</TabsTrigger>
                  </TabsList>
                  <TabsContent value="parameters" className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Parâmetros de query opcionais. O workspace já está
                      definido na URL base.
                    </p>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome / tipo</TableHead>
                          <TableHead>Descrição</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {endpoint.parameters.map((parameter) => (
                          <TableRow key={parameter.name}>
                            <TableCell className="align-top">
                              <code className="whitespace-nowrap text-xs">
                                {parameter.name}
                              </code>
                              <span className="mt-1 block text-xs text-muted-foreground">
                                {parameter.type}
                              </span>
                            </TableCell>
                            <TableCell className="min-w-40 text-muted-foreground">
                              {parameter.description}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TabsContent>
                  <TabsContent value="request" className="mt-4 space-y-4">
                    <CodeBlock label="Endpoint" value={url} onCopy={onCopy} />
                    <CodeBlock
                      label="Exemplo cURL"
                      value={curl}
                      onCopy={onCopy}
                    />
                  </TabsContent>
                  <TabsContent value="response" className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      200 OK · application/json · Exemplo reduzido com dados
                      fictícios.
                    </p>
                    <CodeBlock
                      label="Exemplo de resposta JSON"
                      value={JSON.stringify(endpoint.response, null, 2)}
                      onCopy={onCopy}
                    />
                  </TabsContent>
                  <TabsContent value="notes" className="mt-4">
                    <ul className="list-disc space-y-3 pl-5 text-sm text-muted-foreground">
                      {endpoint.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </TabsContent>
                </Tabs>
              </AccordionContent>
            </AccordionItem>
          );
        })}
        <AccordionItem value="errors" className="rounded-lg border px-4">
          <AccordionTrigger className="text-sm hover:no-underline">
            Códigos de erro
          </AccordionTrigger>
          <AccordionContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Descrição</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {operationApiErrors.map(([status, description]) => (
                  <TableRow key={status}>
                    <TableCell className="font-mono">{status}</TableCell>
                    <TableCell>{description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function CodeBlock({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy: Props["onCopy"];
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-md border">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/50 px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs"
          onClick={() => onCopy(value)}
          aria-label={`Copiar ${label}`}
        >
          <Copy className="h-3.5 w-3.5" />
          Copiar
        </Button>
      </div>
      <pre className="max-h-96 overflow-auto bg-muted/20 p-3 text-xs leading-relaxed">
        <code>{value}</code>
      </pre>
    </div>
  );
}
