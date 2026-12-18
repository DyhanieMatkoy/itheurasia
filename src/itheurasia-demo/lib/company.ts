import { z } from "zod";

const required = z.string().trim().min(1, "Обязательное поле").max(500);
export const companySchema = z.object({
  entityType: z.enum(["legal", "individual"]),
  name: required,
  inn: required,
  kpp: z.string().trim().max(50),
  ogrn: z.string().trim().max(50),
  legalAddress: required,
  postalAddress: required,
  representativeName: required,
  representativePosition: required,
}).superRefine((value, ctx) => {
  if (value.entityType === "legal") {
    for (const field of ["kpp", "ogrn"] as const) {
      if (!value[field]) ctx.addIssue({code:"custom", path:[field], message:"Обязательное поле для юридического лица"});
    }
  }
}).transform(value => value.entityType === "individual" ? {...value, kpp:"", ogrn:""} : value);

export type Company = z.infer<typeof companySchema>;
export const emptyCompany: Company = {entityType:"legal", name:"", inn:"", kpp:"", ogrn:"", legalAddress:"", postalAddress:"", representativeName:"", representativePosition:""};
