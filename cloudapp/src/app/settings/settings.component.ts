import { Component, OnInit } from '@angular/core';
import { CloudAppSettingsService} from '@exlibris/exl-cloudapp-angular-lib';
import { CloudAppConfigService} from '@exlibris/exl-cloudapp-angular-lib';
import { Constants } from '../constants';
import { HttpClient } from '@angular/common/http'; 
import { transformXslt } from '../xslt';


@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})

export class SettingsComponent implements OnInit {
  
  optionSelected: string;
  saving: boolean = false;
  xslFiles = [];
  formattedRecord: string; 
  sampleMarcxml: string = Constants.SAMPLE_MARCXML;
  private previewVersion = 0;

  constructor ( 
    private configService: CloudAppConfigService,
    private settingsService: CloudAppSettingsService,
    private readonly http: HttpClient
  ) {}
  
  ngOnInit() {     this.load();   }

  load() {
    // if the App has inst-level-config - add it to the dropdown
    this.xslFiles = JSON.parse(JSON.stringify(Constants.XSL_FILES)); // clone by val
    this.configService.get().subscribe( response => {
      console.log("Got the config:");      console.log(response);
      if (response.customXsls) {
        response.customXsls.forEach(customXsl => {
          this.xslFiles.push( { id: "instConfig:"+customXsl.name,   name: customXsl.name } );
          console.log("Added another line to the drop-down");
          console.log(this.xslFiles);
        });
      }
    },
    err => console.log(err.message));    


    // change the dropdown to show the selection according to the saved settings
     this.settingsService.get().subscribe( response => {
       console.log("Got the settings:");       console.log(response);
       if (response.xslFile) {
        this.optionSelected = response.xslFile;
        this.onSelectXsl(response.xslFile);
       } else {
        this.onSelectXsl(this.xslFiles[0].id);
       }
     },
     err => console.log(err.message));
  }

  onSelectXsl(xslFileName: string) {
    const version = ++this.previewVersion;
    console.log("Selection changed to: "+ xslFileName);
    let xslFilepath: string = 'assets/' + xslFileName;
    if (xslFilepath.endsWith(".xsl")) {
      // One of the OTB files
      this.http.get(xslFilepath, { responseType: 'application' as 'json'}).subscribe(async data => {
        console.log("Load: "+ xslFilepath);
        const output = await this.runXsl(this.sampleMarcxml,data.toString());
        if (version === this.previewVersion) this.formattedRecord = output;
      })
    } else {
      // XSL configured by the Inst admin - load from the config.
      this.configService.get().subscribe( async response => {
        console.log("Got the config:");        console.log(response);
        if (response.customXsls) {
          const output = await this.runXsl(this.sampleMarcxml,response.customXsls[0].xsl);
          if (version === this.previewVersion) this.formattedRecord = output;
        }
      },
      err => console.log(err.message));    
    }
  }

  async runXsl(xml: string, xsl: string) : Promise<string> {
    try {
      return await transformXslt(xml, xsl);
    } catch (err) {
      console.error('XSLT transformation failed:', err);
      return String(err);
    }
  }

  onSaveBtnClicked(newVal: string) {
    console.log("Saving settings: "+ newVal);
    this.saving=true;
    var toSave = { "xslFile": newVal };
    this.settingsService.set(toSave).subscribe( response => {
      console.log("Saved");
      this.saving=false;
    },
    err => console.log(err.message));
  }


}
