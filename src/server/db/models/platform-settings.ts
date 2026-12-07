import { Schema, models, model, type InferSchemaType } from "mongoose";

const platformSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "platform" },
    platformName: { type: String, default: "SHALMAD AI" },
    brandTagline: {
      type: String,
      default: "AI video & UGC creation that looks genuinely human.",
    },
    logoUrl: { type: String, default: "" },
    logoDarkUrl: { type: String, default: "" },
    logoLightUrl: { type: String, default: "" },
    faviconUrl: { type: String, default: "" },
    faviconDarkUrl: { type: String, default: "" },
    faviconLightUrl: { type: String, default: "" },
    ogImageUrl: { type: String, default: "" },
    themeMode: {
      type: String,
      enum: ["system", "light", "dark"],
      default: "dark",
    },
    accentColor: { type: String, default: "#ef5a2a" },
    currency: { type: String, default: "USD" },
    registrationEnabled: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    paymentInstructions: { type: String, default: "" },
    paymentMethods: { type: [String], default: ["bank_transfer", "mobile_money"] },
    defaultCreditsOnRegister: { type: Number, default: 0, min: 0 },
    legalTermsUrl: { type: String, default: "/terms" },
    legalPrivacyUrl: { type: String, default: "/privacy" },
    legalAcceptableUseUrl: { type: String, default: "/help" },
  },
  { timestamps: true },
);

export type PlatformSettingsDocument = InferSchemaType<typeof platformSettingsSchema> & {
  _id: Schema.Types.ObjectId;
};

export const PlatformSettingsModel =
  models.PlatformSettings || model("PlatformSettings", platformSettingsSchema);
