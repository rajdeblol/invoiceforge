export type EvidenceLabel='ON_CHAIN'|'PRE_BROADCAST'|'CONTROL'|'REJECTED'|'NOT_RUN';
export function evidence(label:EvidenceLabel,claim:string,details:Record<string,unknown>){
 return {label,claim,observedAt:new Date().toISOString(),...details};
}
