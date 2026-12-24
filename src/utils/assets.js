import { assetBasePath } from "@/utils/constants";

/** The address of a file in `public/assets`. */
export function getAssetPath(assetPathFromBase) {
    return `${assetBasePath}/${assetPathFromBase.replace(/^\//, '')}`;
}
