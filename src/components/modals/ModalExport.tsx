import React from "react";
import {format} from "@maplibre/maplibre-gl-style-spec";
import {MdSave} from "react-icons/md";
import {type WithTranslation, withTranslation} from "react-i18next";

import InputButton from "../InputButton";
import Modal from "./Modal";
import style from "../../libs/style";
import type {OnStyleChangedCallback, StyleSpecificationWithId} from "../../libs/definitions";
import {
  clearAuthToken,
  createApiUrl,
  getAuthToken,
  getMapIdFromUrl,
  getResponseMessage,
  notifyStyleSaved,
  redirectToLoginIfConfigured,
  SAVE_FAILED_MESSAGE,
  SAVE_SUCCESS_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
} from "../../libs/terra-cognita";

type ModalExportInternalProps = {
  mapStyle: StyleSpecificationWithId
  onStyleChanged: OnStyleChangedCallback
  isOpen: boolean
  onOpenToggle(): void
  onSetFileHandle(fileHandle: FileSystemFileHandle | null): unknown
  fileHandle: FileSystemFileHandle | null
} & WithTranslation;

type SaveStatus = "idle" | "saving" | "success" | "error";

class ModalExportInternal extends React.Component<ModalExportInternalProps> {
  state = {
    saveStatus: "idle" as SaveStatus,
    saveMessage: "",
  };

  tokenizedStyle() {
    return format(
      style.stripAccessTokens(
        style.replaceAccessTokens(this.props.mapStyle)
      )
    );
  }

  tokenizedStyleObject() {
    return JSON.parse(this.tokenizedStyle()) as StyleSpecificationWithId;
  }

  async saveStyle() {
    const mapId = getMapIdFromUrl();

    if (!mapId) {
      this.setState({
        saveStatus: "error",
        saveMessage: "Map ID missing from URL",
      });
      return;
    }

    const tokenStyle = this.tokenizedStyleObject();

    this.setState({
      saveStatus: "saving",
      saveMessage: "Saving style...",
    });

    try {
      const token = getAuthToken();
      if (!token) {
        throw new Error(SESSION_EXPIRED_MESSAGE);
      }

      const response = await fetch(createApiUrl("/styles/save"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mapId,
          style: tokenStyle,
        }),
      });

      if (response.status === 401) {
        clearAuthToken();
        redirectToLoginIfConfigured();
        throw new Error(SESSION_EXPIRED_MESSAGE);
      }

      if (!response.ok) {
        const msg = await getResponseMessage(response);
        throw new Error(msg || SAVE_FAILED_MESSAGE);
      }

      notifyStyleSaved(mapId, tokenStyle);

      this.setState({
        saveStatus: "success",
        saveMessage: SAVE_SUCCESS_MESSAGE,
      });
    } catch (error) {
      this.setState({
        saveStatus: "error",
        saveMessage: error instanceof Error ? error.message : SAVE_FAILED_MESSAGE,
      });
    }
  }

  render() {
    const t = this.props.t;
    const isSaving = this.state.saveStatus === "saving";
    const isSaved = this.state.saveStatus === "success";
    const hasSaveMessage = this.state.saveStatus !== "idle";

    return <Modal
      data-wd-key="modal:export"
      isOpen={this.props.isOpen}
      onOpenToggle={this.props.onOpenToggle}
      title={t("Save Style")}
      className="maputnik-export-modal"
    >

      <section className="maputnik-modal-section">
        <h1>{t("Save Style")}</h1>
        <p>
          {t("Save this style to your Terra Cognita project.")}
        </p>

        {hasSaveMessage && (
          <div className={`maputnik-save-status maputnik-save-status--${this.state.saveStatus}`}>
            <strong>
              {isSaved ? t(SAVE_SUCCESS_MESSAGE) : isSaving ? t("Saving style") : t(SAVE_FAILED_MESSAGE)}
            </strong>
            <p>{t(this.state.saveMessage)}</p>
          </div>
        )}

        <div className="maputnik-modal-export-buttons">
          <InputButton onClick={this.saveStyle.bind(this)} disabled={isSaving}>
            <MdSave/>
            {isSaving ? t("Saving...") : t("Save")}
          </InputButton>
        </div>
      </section>

    </Modal>;
  }
}

const ModalExport = withTranslation()(ModalExportInternal);
export default ModalExport;
