import { AgreementTool } from "@/components/Agreement";
import { readAgreement } from "@/lib/agreement";
import { loadSettings, staff } from "@/lib/auth";
import { getLead } from "@/lib/data";
import { proposalPrice } from "@/lib/settings";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead } = await getLead(id), { owner } = await staff(), s = await loadSettings();
  const { agency_name, postal_address, price, deposit, accounts, signer_name, signer_title, signature, agreement_ending, agreement_other } = s;
  return <AgreementTool id={id} owner={owner} start={readAgreement(lead.proposal.agreement, lead, s)} s={{ agency_name, postal_address, price, deposit, accounts, signer_name, signer_title, signature, agreement_ending, agreement_other }} pay={{ ...proposalPrice(lead.proposal, s), split: lead.split_offered }} />;
}
