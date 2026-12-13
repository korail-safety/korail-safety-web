"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { AccidentTypeField } from "@/entities/accident-type";
import { TextField } from "@/shared/ui";

import { saveVideoSchema, type SaveVideoFormValues } from "../model/schema";

interface SaveVideoFormProps {
  /** 바깥의 제출 버튼이 form 속성으로 연결할 id */
  formId: string;
  defaultFileName?: string;
  previewGenerationId?: number;
  defaultAccidentType?: string;
  onSave: (values: SaveVideoFormValues) => void;
}

/** 파일명 + 사고 유형을 입력받아 영상을 저장한다 */
export function SaveVideoForm({
  formId,
  defaultFileName = "",
  previewGenerationId,
  defaultAccidentType = "",
  onSave,
}: SaveVideoFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SaveVideoFormValues>({
    resolver: zodResolver(saveVideoSchema),
    defaultValues: {
      fileName: defaultFileName,
      accidentTypeName: defaultAccidentType,
    },
  });

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit(onSave)}
      // 입력칸에서 Enter를 눌러도 저장(제출)되지 않게 한다. 저장은 버튼으로만
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          (event.target as HTMLElement).tagName === "INPUT"
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col gap-4"
    >
      <TextField
        label={previewGenerationId ? "영상 제목" : "파일명"}
        placeholder={
          previewGenerationId
            ? "인트로에 표시할 제목을 입력해 주세요."
            : "파일명을 입력해 주세요."
        }
        maxLength={100}
        error={errors.fileName?.message}
        {...register("fileName")}
      />
      <Controller
        control={control}
        name="accidentTypeName"
        render={({ field }) => (
          <AccidentTypeField
            value={field.value}
            onChange={field.onChange}
            error={errors.accidentTypeName?.message}
          />
        )}
      />
    </form>
  );
}
